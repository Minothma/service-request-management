import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';

import type {
  Prisma,
  Request as RequestRecord,
} from '../../generated/prisma/client';

import {
  UserRole,
  RequestStatus,
  RequestEventType,
} from '../../generated/prisma/enums';

import { ClockService } from '../../common/clock/clock.service';

import type { AuthenticatedUser } from '../auth/auth.types';

import { UpdateRequestStatusDto } from './dto/update-request-status.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { RecordProgressDto } from './dto/record-progress.dto';

import { REQUEST_SELECT } from './requests.service';

import {
  calculateDueAt,
  isOverdue,
} from './utils/sla.utils';

type EventDetails = Omit<
  Prisma.RequestEventUncheckedCreateInput,
  | 'id'
  | 'requestId'
  | 'actorId'
  | 'sequence'
  | 'occurredAt'
>;

@Injectable()
export class RequestLifecycleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  // ========================================================
  // 01. Role validation
  // ========================================================

  private requireRole(
    actor: AuthenticatedUser,
    role: UserRole,
  ): void {
    if (actor.role !== role) {
      throw new ForbiddenException(
        'You do not have permission for this operation',
      );
    }
  }

  // ========================================================
  // 02. Technician ownership validation
  // ========================================================

  private ensureAccess(
    assignedTechnicianId: string | null,
    actor: AuthenticatedUser,
  ): void {
    if (
      actor.role === UserRole.TECHNICIAN &&
      assignedTechnicianId !== actor.id
    ) {
      throw new ForbiddenException(
        'You can only access requests assigned to you',
      );
    }
  }

  // ========================================================
  // 03. Load request and validate version
  // ========================================================

  private async loadForMutation(
    tx: Prisma.TransactionClient,
    id: string,
    expectedVersion: number,
    actor: AuthenticatedUser,
  ): Promise<RequestRecord> {
    const request = await tx.request.findUnique({
      where: { id },
    });

    if (!request) {
      throw new NotFoundException(
        'Service request not found',
      );
    }

    this.ensureAccess(
      request.assignedTechnicianId,
      actor,
    );

    if (request.version !== expectedVersion) {
      throw new ConflictException(
        'Request has been modified. Reload and try again.',
      );
    }

    return request;
  }

  // ========================================================
  // 04. Validate allowed source status
  // ========================================================

  private requireStatus(
    request: RequestRecord,
    allowedStatuses: RequestStatus[],
  ): void {
    if (!allowedStatuses.includes(request.status)) {
      throw new ConflictException(
        `Operation is not allowed from ${request.status} status`,
      );
    }
  }

  // ========================================================
  // 05. Validate chronological mutation time
  // ========================================================

  private mutationTime(
    request: RequestRecord,
  ): Date {
    const now = this.clock.now();

    if (
      now.getTime() <
      request.updatedAt.getTime()
    ) {
      throw new ConflictException(
        'Clock time is earlier than the last request update',
      );
    }

    return now;
  }

  // ========================================================
  // 06. Persist atomic mutation and activity event
  // ========================================================

  private async persistMutation(
    tx: Prisma.TransactionClient,
    request: RequestRecord,
    actor: AuthenticatedUser,
    changes: Prisma.RequestUncheckedUpdateManyInput,
    eventDetails: EventDetails,
    now: Date,
  ) {
    const result = await tx.request.updateMany({
      where: {
        id: request.id,
        version: request.version,
        status: request.status,
      },

      data: {
        ...changes,

        version: {
          increment: 1,
        },

        updatedAt: now,
      },
    });

    if (result.count !== 1) {
      throw new ConflictException(
        'Concurrent modification detected. Reload and try again.',
      );
    }

    const event = await tx.requestEvent.create({
      data: {
        ...eventDetails,

        requestId: request.id,
        actorId: actor.id,
        sequence: request.version + 1,
        occurredAt: now,
      },
    });

    const updatedRequest =
      await tx.request.findUniqueOrThrow({
        where: {
          id: request.id,
        },

        select: REQUEST_SELECT,
      });

    return {
      request: updatedRequest,
      event,
    };
  }

  // ========================================================
  // 07. Change request lifecycle status
  // ========================================================

  async changeStatus(
    id: string,
    dto: UpdateRequestStatusDto,
    actor: AuthenticatedUser,
  ) {
    if (
      dto.assignedTechnicianId !== undefined &&
      dto.status !== RequestStatus.ASSIGNED
    ) {
      throw new BadRequestException(
        'Technician assignment is only valid for ASSIGNED status',
      );
    }

    if (
      dto.resolutionNotes !== undefined &&
      dto.status !== RequestStatus.RESOLVED
    ) {
      throw new BadRequestException(
        'Resolution notes are only accepted when resolving a request',
      );
    }

    return this.prisma.$transaction(
      async (tx) => {
        const request = await this.loadForMutation(
          tx,
          id,
          dto.version,
          actor,
        );

        const now = this.mutationTime(request);

        switch (dto.status) {

          // ----------------------------------------------
          // NEW -> TRIAGED
          // ----------------------------------------------

          case RequestStatus.TRIAGED: {
            this.requireRole(
              actor,
              UserRole.INTAKE_STAFF,
            );

            this.requireStatus(request, [
              RequestStatus.NEW,
            ]);

            return this.persistMutation(
              tx,
              request,
              actor,
              {
                status: RequestStatus.TRIAGED,
              },
              {
                type: RequestEventType.STATUS_CHANGED,
                fromStatus: request.status,
                toStatus: RequestStatus.TRIAGED,

                notes:
                  dto.notes ??
                  'Request reviewed and triaged',
              },
              now,
            );
          }

          // ----------------------------------------------
          // TRIAGED -> ASSIGNED
          // ASSIGNED -> ASSIGNED (Reassignment)
          // ----------------------------------------------

          case RequestStatus.ASSIGNED: {
            this.requireRole(
              actor,
              UserRole.COORDINATOR,
            );

            this.requireStatus(request, [
              RequestStatus.TRIAGED,
              RequestStatus.ASSIGNED,
            ]);

            if (!dto.assignedTechnicianId) {
              throw new BadRequestException(
                'Assigned technician is required',
              );
            }

            const technician =
              await tx.user.findUnique({
                where: {
                  id: dto.assignedTechnicianId.toLowerCase(),
                },

                select: {
                  id: true,
                  role: true,
                  isActive: true,
                },
              });

            if (
              !technician ||
              !technician.isActive ||
              technician.role !== UserRole.TECHNICIAN
            ) {
              throw new BadRequestException(
                'Selected user is not an eligible technician',
              );
            }

            const isReassignment =
              request.status === RequestStatus.ASSIGNED;

            if (
              isReassignment &&
              request.assignedTechnicianId === technician.id
            ) {
              throw new ConflictException(
                'Request is already assigned to this technician',
              );
            }

            return this.persistMutation(
              tx,
              request,
              actor,
              {
                status: RequestStatus.ASSIGNED,
                assignedTechnicianId: technician.id,
              },
              {
                type: isReassignment
                  ? RequestEventType.REASSIGNED
                  : RequestEventType.ASSIGNED,

                fromStatus: request.status,
                toStatus: RequestStatus.ASSIGNED,

                previousTechnicianId:
                  request.assignedTechnicianId,

                newTechnicianId: technician.id,

                notes:
                  dto.notes ??
                  (
                    isReassignment
                      ? 'Technician reassigned'
                      : 'Technician assigned'
                  ),
              },
              now,
            );
          }

          // ----------------------------------------------
          // ASSIGNED -> RESOLVED
          // ----------------------------------------------

          case RequestStatus.RESOLVED: {
            this.requireRole(
              actor,
              UserRole.TECHNICIAN,
            );

            this.requireStatus(request, [
              RequestStatus.ASSIGNED,
            ]);

            const resolutionNotes =
              dto.resolutionNotes?.trim();

            if (!resolutionNotes) {
              throw new BadRequestException(
                'Resolution notes are required',
              );
            }

            return this.persistMutation(
              tx,
              request,
              actor,
              {
                status: RequestStatus.RESOLVED,
                resolutionNotes,
                resolvedAt: now,
              },
              {
                type: RequestEventType.RESOLVED,
                fromStatus: request.status,
                toStatus: RequestStatus.RESOLVED,
                notes: resolutionNotes,
              },
              now,
            );
          }

          // ----------------------------------------------
          // RESOLVED -> CLOSED
          // ----------------------------------------------

          case RequestStatus.CLOSED: {
            this.requireRole(
              actor,
              UserRole.COORDINATOR,
            );

            this.requireStatus(request, [
              RequestStatus.RESOLVED,
            ]);

            if (
              !request.resolutionNotes?.trim() ||
              !request.resolvedAt
            ) {
              throw new ConflictException(
                'A request cannot be closed without resolution details',
              );
            }

            const closureNotes =
              dto.notes?.trim();

            if (!closureNotes) {
              throw new BadRequestException(
                'Closure notes are required',
              );
            }

            return this.persistMutation(
              tx,
              request,
              actor,
              {
                status: RequestStatus.CLOSED,
                closedAt: now,
              },
              {
                type: RequestEventType.CLOSED,
                fromStatus: request.status,
                toStatus: RequestStatus.CLOSED,
                notes: closureNotes,
              },
              now,
            );
          }

          // ----------------------------------------------
          // All other transitions are invalid
          // ----------------------------------------------

          default:
            throw new ConflictException(
              'Requested status transition is not allowed',
            );
        }
      },
      {
        maxWait: 20000,
        timeout: 30000,
      },
    );
  }

  // ========================================================
  // 08. Correct request details before assignment
  // ========================================================

  async updateRequest(
    id: string,
    dto: UpdateRequestDto,
    actor: AuthenticatedUser,
  ) {
    this.requireRole(
      actor,
      UserRole.INTAKE_STAFF,
    );

    return this.prisma.$transaction(
      async (tx) => {
        const request = await this.loadForMutation(
          tx,
          id,
          dto.version,
          actor,
        );

        this.requireStatus(request, [
          RequestStatus.NEW,
          RequestStatus.TRIAGED,
        ]);

        const category =
          dto.category ?? request.category;

        const title =
          dto.title ?? request.title;

        const description =
          dto.description ?? request.description;

        const priority =
          dto.priority ?? request.priority;

        // Reject updates that do not modify any field

        const hasChanges =
          category !== request.category ||
          title !== request.title ||
          description !== request.description ||
          priority !== request.priority;

        if (!hasChanges) {
          throw new BadRequestException(
            'No request details have changed',
          );
        }

        // Recalculate SLA using original creation time

        const dueAt =
          priority !== request.priority
            ? calculateDueAt(
                request.createdAt,
                priority,
              )
            : request.dueAt;

        const now = this.mutationTime(request);

        // Persist correction and audit history atomically

        return this.persistMutation(
          tx,
          request,
          actor,
          {
            category,
            title,
            description,
            priority,
            dueAt,
          },
          {
            type: RequestEventType.UPDATED,
            fromStatus: request.status,
            toStatus: request.status,

            notes:
              'Request details corrected by intake staff',

            metadata: {
              before: {
                category: request.category,
                title: request.title,
                description: request.description,
                priority: request.priority,
                dueAt: request.dueAt.toISOString(),
              },

              after: {
                category,
                title,
                description,
                priority,
                dueAt: dueAt.toISOString(),
              },
            },
          },
          now,
        );
      },
      {
        maxWait: 20000,
        timeout: 30000,
      },
    );
  }

  // ========================================================
  // 09. Record progress by assigned technician
  // ========================================================

  async recordProgress(
    id: string,
    dto: RecordProgressDto,
    actor: AuthenticatedUser,
  ) {
    this.requireRole(
      actor,
      UserRole.TECHNICIAN,
    );

    return this.prisma.$transaction(
      async (tx) => {
        const request = await this.loadForMutation(
          tx,
          id,
          dto.version,
          actor,
        );

        this.requireStatus(request, [
          RequestStatus.ASSIGNED,
        ]);

        const now = this.mutationTime(request);

        // Preserve existing status and increment version

        return this.persistMutation(
          tx,
          request,
          actor,
          {},
          {
            type: RequestEventType.PROGRESS_RECORDED,

            fromStatus: request.status,
            toStatus: request.status,

            notes: dto.notes,
          },
          now,
        );
      },
      {
        maxWait: 20000,
        timeout: 30000,
      },
    );
  }

  // ========================================================
  // 10. Get request details and chronological history
  // ========================================================

  async findOne(
    id: string,
    actor: AuthenticatedUser,
  ) {
    const request =
      await this.prisma.request.findUnique({
        where: {
          id,
        },

        select: {
          ...REQUEST_SELECT,

          events: {
            orderBy: {
              sequence: 'asc',
            },

            select: {
              id: true,
              sequence: true,
              type: true,
              fromStatus: true,
              toStatus: true,
              notes: true,
              metadata: true,
              occurredAt: true,

              actor: {
                select: {
                  id: true,
                  name: true,
                  role: true,
                },
              },

              previousTechnician: {
                select: {
                  id: true,
                  name: true,
                },
              },

              newTechnician: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

    if (!request) {
      throw new NotFoundException(
        'Service request not found',
      );
    }

    this.ensureAccess(
      request.assignedTechnicianId,
      actor,
    );

    return {
      ...request,

      overdue: isOverdue(
        request.status,
        request.dueAt,
        this.clock.now(),
      ),
    };
  }
}