import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';

import type { Prisma } from '../../generated/prisma/client';

import {
  CustomerStatus,
} from '../../generated/prisma/enums';

import { CreateCustomerDto } from './dto/create-customer.dto';
import { CustomerQueryDto } from './dto/customer-query.dto';
import { CheckDuplicatesDto } from './dto/check-duplicates.dto';
import { CreateServiceLocationDto } from './dto/create-service-location.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

import {
  normalizeEmail,
  normalizePhone,
} from './utils/contact-normalization';

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // ========================================================
  // 01. Find possible duplicate contacts
  // ========================================================

  private async findDuplicateMatches(
    db: Prisma.TransactionClient,
    phone?: string,
    email?: string,
    excludeContactId?: string,
  ) {
    const conditions: Prisma.ContactWhereInput[] = [];

    if (phone) {
      conditions.push({ phone });
    }

    if (email) {
      conditions.push({ email });
    }

    if (conditions.length === 0) {
      throw new BadRequestException(
        'At least one contact field is required',
      );
    }

    const contacts = await db.contact.findMany({
      where: {
        OR: conditions,

        ...(excludeContactId
          ? {
              id: {
                not: excludeContactId,
              },
            }
          : {}),
      },

      select: {
        id: true,
        name: true,
        phone: true,
        email: true,

        customer: {
          select: {
            id: true,
            ref: true,
            name: true,
          },
        },

        serviceLocation: {
          select: {
            id: true,
            label: true,
          },
        },
      },

      orderBy: {
        id: 'asc',
      },

      take: 50,
    });

    const matches = contacts.map((contact) => ({
      contactId: contact.id,
      contactName: contact.name,
      customer: contact.customer,
      serviceLocation: contact.serviceLocation,

      matchedFields: [
        ...(phone && contact.phone === phone
          ? ['phone']
          : []),

        ...(email && contact.email === email
          ? ['email']
          : []),
      ],
    }));

    return {
      hasDuplicates: matches.length > 0,
      matches,
    };
  }

  // ========================================================
  // 02. Check duplicates before registration
  // ========================================================

  async checkDuplicates(dto: CheckDuplicatesDto) {
    const phone = dto.phone
      ? normalizePhone(dto.phone)
      : undefined;

    const email = dto.email
      ? normalizeEmail(dto.email)
      : undefined;

    return this.findDuplicateMatches(
      this.prisma,
      phone,
      email,
    );
  }

  // ========================================================
  // 03. Register customer and primary contact
  // ========================================================

  async create(dto: CreateCustomerDto) {
    const phone = normalizePhone(dto.phone);
    const email = normalizeEmail(dto.email);

    return this.prisma.$transaction(
      async (tx) => {
        const duplicateWarnings =
          await this.findDuplicateMatches(
            tx,
            phone,
            email,
          );

        const sequence =
          await tx.$queryRaw<{ value: bigint }[]>`
            SELECT nextval(
              'customer_reference_seq'
            ) AS value
          `;

        const reference =
          `CUS-${sequence[0].value
            .toString()
            .padStart(6, '0')}`;

        const customer = await tx.customer.create({
          data: {
            ref: reference,
            name: dto.name,

            contacts: {
              create: {
                name: dto.contactName ?? dto.name,
                phone,
                email,
                isPrimary: true,
              },
            },
          },

          include: {
            contacts: true,
            locations: true,
          },
        });

        return {
          customer,
          duplicateWarnings,
        };
      },
      {
        maxWait: 20000,
        timeout: 30000,
      },
    );
  }

  // ========================================================
  // 04. Customer directory, search and pagination
  // ========================================================

  async findAll(query: CustomerQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const search = query.search?.trim();

    const where: Prisma.CustomerWhereInput = search
      ? {
          OR: [
            {
              name: {
                contains: search,
                mode: 'insensitive',
              },
            },

            {
              ref: {
                contains: search,
                mode: 'insensitive',
              },
            },

            {
              contacts: {
                some: {
                  OR: [
                    {
                      email: {
                        contains: search,
                        mode: 'insensitive',
                      },
                    },

                    {
                      phone: {
                        contains: search,
                      },
                    },
                  ],
                },
              },
            },
          ],
        }
      : {};

    const [customers, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,

        skip: (page - 1) * limit,
        take: limit,

        orderBy: [
          { name: 'asc' },
          { id: 'asc' },
        ],

        include: {
          contacts: {
            where: {
              isPrimary: true,
            },
          },

          _count: {
            select: {
              locations: true,
            },
          },
        },
      }),

      this.prisma.customer.count({
        where,
      }),
    ]);

    return {
      data: customers,

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ========================================================
  // 05. Get customer details
  // ========================================================

  async findOne(id: string) {
    const customer =
      await this.prisma.customer.findUnique({
        where: {
          id,
        },

        include: {
          contacts: {
            orderBy: {
              createdAt: 'asc',
            },
          },

          locations: {
            orderBy: {
              label: 'asc',
            },
          },
        },
      });

    if (!customer) {
      throw new NotFoundException(
        'Customer not found',
      );
    }

    return customer;
  }

  // ========================================================
  // 06. Create service location and location contact
  // ========================================================

  async createLocation(
    customerId: string,
    dto: CreateServiceLocationDto,
  ) {
    const phone = dto.phone
      ? normalizePhone(dto.phone)
      : undefined;

    const email = dto.email
      ? normalizeEmail(dto.email)
      : undefined;

    if (!phone && !email) {
      throw new BadRequestException(
        'At least one phone number or email is required',
      );
    }

    return this.prisma.$transaction(
      async (tx) => {
        const customer =
          await tx.customer.findUnique({
            where: {
              id: customerId,
            },
          });

        if (!customer) {
          throw new NotFoundException(
            'Customer not found',
          );
        }

        if (
          customer.status !== CustomerStatus.ACTIVE
        ) {
          throw new ConflictException(
            'Cannot add locations to an inactive customer',
          );
        }

        const duplicateWarnings =
          await this.findDuplicateMatches(
            tx,
            phone,
            email,
          );

        const location =
          await tx.serviceLocation.create({
            data: {
              customerId,
              label: dto.label,
              address: dto.address,
            },
          });

        const contact = await tx.contact.create({
          data: {
            customerId,
            serviceLocationId: location.id,
            name: dto.contactName,
            phone,
            email,
            isPrimary: false,
          },
        });

        return {
          location: {
            ...location,
            contacts: [contact],
          },

          duplicateWarnings,
        };
      },
      {
        maxWait: 20000,
        timeout: 30000,
      },
    );
  }

  // ========================================================
  // 07. Get all service locations of a customer
  // ========================================================

  async findLocations(customerId: string) {
    const customer =
      await this.prisma.customer.findUnique({
        where: {
          id: customerId,
        },

        select: {
          id: true,
        },
      });

    if (!customer) {
      throw new NotFoundException(
        'Customer not found',
      );
    }

    return this.prisma.serviceLocation.findMany({
      where: {
        customerId,
      },

      include: {
        contacts: true,
      },

      orderBy: [
        { label: 'asc' },
        { id: 'asc' },
      ],
    });
  }

  // ========================================================
  // 08. Update customer and primary contact
  // ========================================================

  async update(
    id: string,
    dto: UpdateCustomerDto,
  ) {
    if (
      dto.name === undefined &&
      dto.contactName === undefined &&
      dto.phone === undefined &&
      dto.email === undefined &&
      dto.status === undefined
    ) {
      throw new BadRequestException(
        'No update fields provided',
      );
    }

    const phone =
      dto.phone !== undefined
        ? normalizePhone(dto.phone)
        : undefined;

    const email =
      dto.email !== undefined
        ? normalizeEmail(dto.email)
        : undefined;

    return this.prisma.$transaction(
      async (tx) => {
        const customer =
          await tx.customer.findUnique({
            where: {
              id,
            },

            include: {
              contacts: {
                where: {
                  isPrimary: true,
                },
              },
            },
          });

        if (!customer) {
          throw new NotFoundException(
            'Customer not found',
          );
        }

        const primaryContact =
          customer.contacts[0];

        if (!primaryContact) {
          throw new ConflictException(
            'Customer primary contact is missing',
          );
        }

        const duplicateWarnings =
          phone !== undefined || email !== undefined
            ? await this.findDuplicateMatches(
                tx,
                phone ??
                  primaryContact.phone ??
                  undefined,
                email ??
                  primaryContact.email ??
                  undefined,
                primaryContact.id,
              )
            : {
                hasDuplicates: false,
                matches: [],
              };

        if (
          dto.contactName !== undefined ||
          phone !== undefined ||
          email !== undefined
        ) {
          await tx.contact.update({
            where: {
              id: primaryContact.id,
            },

            data: {
              ...(dto.contactName !== undefined
                ? { name: dto.contactName }
                : {}),

              ...(phone !== undefined
                ? { phone }
                : {}),

              ...(email !== undefined
                ? { email }
                : {}),
            },
          });
        }

        const updatedCustomer =
          await tx.customer.update({
            where: {
              id,
            },

            data: {
              ...(dto.name !== undefined
                ? { name: dto.name }
                : {}),

              ...(dto.status !== undefined
                ? { status: dto.status }
                : {}),

              updatedAt: new Date(),
            },

            include: {
              contacts: true,
              locations: true,
            },
          });

        return {
          customer: updatedCustomer,
          duplicateWarnings,
        };
      },
      {
        maxWait: 20000,
        timeout: 30000,
      },
    );
  }
}