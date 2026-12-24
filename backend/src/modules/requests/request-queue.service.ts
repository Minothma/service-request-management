import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';

import type { Prisma } from '../../generated/prisma/client';

import { RequestStatus, UserRole } from '../../generated/prisma/enums';

import { ClockService } from '../../common/clock/clock.service';

import type { AuthenticatedUser } from '../auth/auth.types';

import { RequestQueryDto } from './dto/request-query.dto';

import { REQUEST_SELECT } from './requests.service';

import { isOverdue } from './utils/sla.utils';

@Injectable()
export class RequestQueueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  // ========================================================
  // 01. Build permission-aware request filters
  // ========================================================

  private buildWhere(
    query: RequestQueryDto,
    actor: AuthenticatedUser,
    now: Date,
  ): Prisma.RequestWhereInput {
    const filters: Prisma.RequestWhereInput[] = [];

    // Technicians can only view their assigned requests

    if (actor.role === UserRole.TECHNICIAN) {
      filters.push({
        assignedTechnicianId: actor.id,
      });
    }

    // Priority filter

    if (query.priority !== undefined) {
      filters.push({
        priority: query.priority,
      });
    }

    // Status filter

    if (query.status !== undefined) {
      filters.push({
        status: query.status,
      });
    }

    // Assigned technician filter

    if (query.assignedTechnicianId !== undefined) {
      filters.push({
        assignedTechnicianId: query.assignedTechnicianId,
      });
    }

    // Search across request and related records

    const search = query.search?.trim();

    if (search) {
      filters.push({
        OR: [
          {
            reference: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            title: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            category: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            customer: {
              is: {
                name: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            },
          },
          {
            customer: {
              is: {
                ref: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            },
          },
          {
            serviceLocation: {
              is: {
                label: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            },
          },
          {
            assignedTechnician: {
              is: {
                name: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            },
          },
        ],
      });
    }

    // Overdue open requests

    if (query.overdue === true) {
      filters.push({
        status: {
          notIn: [RequestStatus.RESOLVED, RequestStatus.CLOSED],
        },

        dueAt: {
          lt: now,
        },
      });
    }

    // Requests that are not overdue

    if (query.overdue === false) {
      filters.push({
        OR: [
          {
            status: {
              in: [RequestStatus.RESOLVED, RequestStatus.CLOSED],
            },
          },
          {
            dueAt: {
              gte: now,
            },
          },
        ],
      });
    }

    return filters.length > 0
      ? {
          AND: filters,
        }
      : {};
  }

  // ========================================================
  // 02. Retrieve request queue
  // ========================================================

  async findAll(query: RequestQueryDto, actor: AuthenticatedUser) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    // Use a single clock snapshot

    const now = this.clock.now();

    const where = this.buildWhere(query, actor, now);

    // Retrieve paginated requests and filtered status counts
    // within a consistent database transaction

    const [
      requests,
      total,
      newCount,
      triagedCount,
      assignedCount,
      resolvedCount,
      closedCount,
    ] = await this.prisma.$transaction(
      [
        // Paginated request records

        this.prisma.request.findMany({
          where,

          skip: (page - 1) * limit,
          take: limit,

          orderBy: [
            {
              dueAt: 'asc',
            },
            {
              reference: 'asc',
            },
          ],

          select: REQUEST_SELECT,
        }),

        // Total matching requests

        this.prisma.request.count({
          where,
        }),

        // NEW count

        this.prisma.request.count({
          where: {
            AND: [
              where,
              {
                status: RequestStatus.NEW,
              },
            ],
          },
        }),

        // TRIAGED count

        this.prisma.request.count({
          where: {
            AND: [
              where,
              {
                status: RequestStatus.TRIAGED,
              },
            ],
          },
        }),

        // ASSIGNED count

        this.prisma.request.count({
          where: {
            AND: [
              where,
              {
                status: RequestStatus.ASSIGNED,
              },
            ],
          },
        }),

        // RESOLVED count

        this.prisma.request.count({
          where: {
            AND: [
              where,
              {
                status: RequestStatus.RESOLVED,
              },
            ],
          },
        }),

        // CLOSED count

        this.prisma.request.count({
          where: {
            AND: [
              where,
              {
                status: RequestStatus.CLOSED,
              },
            ],
          },
        }),
      ],
      {
        isolationLevel: 'RepeatableRead',
      },
    );

    // Build filtered status summary

    const statusCounts: Record<RequestStatus, number> = {
      NEW: newCount,
      TRIAGED: triagedCount,
      ASSIGNED: assignedCount,
      RESOLVED: resolvedCount,
      CLOSED: closedCount,
    };

    // Calculate overdue indicators

    const data = requests.map((request) => ({
      ...request,

      overdue: isOverdue(request.status, request.dueAt, now),
    }));

    const totalPages = Math.ceil(total / limit);

    return {
      data,

      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },

      statusCounts,

      asOf: now.toISOString(),
    };
  }
}
