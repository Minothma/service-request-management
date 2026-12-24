import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';

import { Prisma } from '../../generated/prisma/client';

import {
  CustomerStatus,
  UserRole,
  RequestStatus,
  RequestEventType,
} from '../../generated/prisma/enums';

import { ClockService } from '../../common/clock/clock.service';

import type {
  AuthenticatedUser,
} from '../auth/auth.types';

import { CreateRequestDto } from './dto/create-request.dto';

import { calculateDueAt } from './utils/sla.utils';

import {
  createRequestFingerprint,
} from './utils/request-fingerprint';

// ============================================================
// Public request response fields
// ============================================================

export const REQUEST_SELECT = {
  id: true,
  reference: true,
  clientRequestId: true,

  customerId: true,
  serviceLocationId: true,
  createdById: true,
  assignedTechnicianId: true,

  category: true,
  title: true,
  description: true,

  priority: true,
  status: true,

  createdAt: true,
  dueAt: true,
  updatedAt: true,

  resolutionNotes: true,
  resolvedAt: true,
  closedAt: true,

  version: true,

  customer: {
    select: {
      id: true,
      ref: true,
      name: true,
      status: true,
    },
  },

  serviceLocation: {
    select: {
      id: true,
      label: true,
      address: true,
    },
  },

  createdBy: {
    select: {
      id: true,
      name: true,
    },
  },

  assignedTechnician: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.RequestSelect;

const REPLAY_SELECT = {
  ...REQUEST_SELECT,
  creationFingerprint: true,
} satisfies Prisma.RequestSelect;

type StoredRequest = Prisma.RequestGetPayload<{
  select: typeof REPLAY_SELECT;
}>;

// ============================================================
// Requests Service
// ============================================================

@Injectable()
export class RequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  // ========================================================
  // 01. Handle repeated client request IDs
  // ========================================================

  private replayExistingRequest(
    existing: StoredRequest,
    actorId: string,
    fingerprint: string,
  ) {
    if (existing.createdById !== actorId) {
      throw new ConflictException(
        'Client request ID has already been used',
      );
    }

    if (
      existing.creationFingerprint !== fingerprint
    ) {
      throw new ConflictException(
        'Client request ID was already used for different request data',
      );
    }

    const {
      creationFingerprint,
      ...request
    } = existing;

    return {
      request,
      replayed: true,
    };
  }

  // ========================================================
  // 02. Create service request
  // ========================================================

  async create(
    dto: CreateRequestDto,
    actor: AuthenticatedUser,
  ) {
    // Enforce actor permissions

    if (actor.role !== UserRole.INTAKE_STAFF) {
      throw new ForbiddenException(
        'Only intake staff can create service requests',
      );
    }

    // Normalize the creation payload

    const input: CreateRequestDto = {
      clientRequestId:
        dto.clientRequestId.toLowerCase(),

      customerId:
        dto.customerId.toLowerCase(),

      serviceLocationId:
        dto.serviceLocationId.toLowerCase(),

      category: dto.category.trim(),
      title: dto.title.trim(),
      description: dto.description.trim(),

      priority: dto.priority,
    };

    const fingerprint =
      createRequestFingerprint(input);

    try {
      return await this.prisma.$transaction(
        async (tx) => {

          // ----------------------------------------------
          // A. Check for an existing client request ID
          // ----------------------------------------------

          const existing =
            await tx.request.findUnique({
              where: {
                clientRequestId:
                  input.clientRequestId,
              },

              select: REPLAY_SELECT,
            });

          if (existing) {
            return this.replayExistingRequest(
              existing,
              actor.id,
              fingerprint,
            );
          }

          // ----------------------------------------------
          // B. Validate selected customer
          // ----------------------------------------------

          const customers =
            await tx.$queryRaw<
              {
                id: string;
                status: CustomerStatus;
              }[]
            >`
              SELECT
                "id",
                "status"::text AS status
              FROM "Customer"
              WHERE "id" =
                CAST(${input.customerId} AS uuid)
              FOR SHARE
            `;

          const customer = customers[0];

          if (!customer) {
            throw new NotFoundException(
              'Customer not found',
            );
          }

          if (
            customer.status !==
            CustomerStatus.ACTIVE
          ) {
            throw new ConflictException(
              'Cannot create a request for an inactive customer',
            );
          }

          // ----------------------------------------------
          // C. Validate customer-location ownership
          // ----------------------------------------------

          const location =
            await tx.serviceLocation.findUnique({
              where: {
                customerId_id: {
                  customerId: input.customerId,
                  id: input.serviceLocationId,
                },
              },

              select: {
                id: true,
                customerId: true,
              },
            });

          if (!location) {
            throw new BadRequestException(
              'Selected service location does not belong to the selected customer',
            );
          }

          // ----------------------------------------------
          // D. Calculate SLA deadline
          // ----------------------------------------------

          const createdAt = this.clock.now();

          const dueAt = calculateDueAt(
            createdAt,
            input.priority,
          );

          // ----------------------------------------------
          // E. Generate unique request reference
          // ----------------------------------------------

          const sequence =
            await tx.$queryRaw<
              { value: bigint }[]
            >`
              SELECT nextval(
                'request_reference_seq'
              ) AS value
            `;

          const reference =
            `REQ-${sequence[0].value
              .toString()
              .padStart(6, '0')}`;

          // ----------------------------------------------
          // F. Persist service request
          // ----------------------------------------------

          const request =
            await tx.request.create({
              data: {
                reference,

                clientRequestId:
                  input.clientRequestId,

                creationFingerprint:
                  fingerprint,

                customerId:
                  input.customerId,

                serviceLocationId:
                  input.serviceLocationId,

                createdById: actor.id,

                category: input.category,
                title: input.title,
                description: input.description,

                priority: input.priority,
                status: RequestStatus.NEW,

                createdAt,
                dueAt,
                updatedAt: createdAt,

                version: 1,
              },

              select: REQUEST_SELECT,
            });

          // ----------------------------------------------
          // G. Create initial activity event
          // ----------------------------------------------

          await tx.requestEvent.create({
            data: {
              requestId: request.id,
              actorId: actor.id,

              type:
                RequestEventType.CREATED,

              sequence: 1,

              toStatus:
                RequestStatus.NEW,

              notes:
                'Service request created',

              occurredAt: createdAt,
            },
          });

          // ----------------------------------------------
          // H. Return successful creation result
          // ----------------------------------------------

          return {
            request,
            replayed: false,
          };
        },

        {
          maxWait: 20000,
          timeout: 30000,
        },
      );
    } catch (error) {

      // ----------------------------------------------
      // Handle concurrent duplicate submissions
      // ----------------------------------------------

      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing =
          await this.prisma.request.findUnique({
            where: {
              clientRequestId:
                input.clientRequestId,
            },

            select: REPLAY_SELECT,
          });

        if (existing) {
          return this.replayExistingRequest(
            existing,
            actor.id,
            fingerprint,
          );
        }
      }

      throw error;
    }
  }
}