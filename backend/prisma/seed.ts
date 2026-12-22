import 'dotenv/config';

import { createHash } from 'node:crypto';
import { hash } from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';

import {
  Prisma,
  PrismaClient,
} from '../src/generated/prisma/client';

import {
  UserRole,
  Priority,
  RequestStatus,
  RequestEventType,
} from '../src/generated/prisma/enums';

// ============================================================
// Database configuration
// ============================================================

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required');
}

const seedPassword = process.env.SEED_PASSWORD;

if (!seedPassword || seedPassword.length < 12) {
  throw new Error(
    'SEED_PASSWORD must contain at least 12 characters',
  );
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

// Fixed clock for reproducible SLA demonstrations
const DEMO_NOW = new Date('2026-01-15T12:00:00.000Z');

const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

// ============================================================
// Helper functions
// ============================================================

function fixtureId(number: number): string {
  return `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
}

function phoneNumber(number: number): string {
  return `+1202555${String(100 + number).padStart(4, '0')}`;
}

function fingerprint(input: object): string {
  return createHash('sha256')
    .update(JSON.stringify(input))
    .digest('hex');
}

function calculateCreatedAt(
  dueAt: Date,
  priority: Priority,
): Date {
  const slaHours = {
    [Priority.URGENT]: 4,
    [Priority.NORMAL]: 24,
    [Priority.LOW]: 72,
  };

  return new Date(
    dueAt.getTime() - slaHours[priority] * HOUR,
  );
}

async function nextCustomerReference(
  tx: Prisma.TransactionClient,
): Promise<string> {
  const result = await tx.$queryRaw<{ value: bigint }[]>`
    SELECT nextval('customer_reference_seq') AS value
  `;

  return `CUS-${result[0].value.toString().padStart(6, '0')}`;
}

async function nextRequestReference(
  tx: Prisma.TransactionClient,
): Promise<string> {
  const result = await tx.$queryRaw<{ value: bigint }[]>`
    SELECT nextval('request_reference_seq') AS value
  `;

  return `REQ-${result[0].value.toString().padStart(6, '0')}`;
}

// ============================================================
// Seed data
// ============================================================

async function main() {
  await prisma.$connect();

  await prisma.$queryRaw`SELECT 1`;

  console.log('Database connection established.');

  const passwordHash = await hash(seedPassword!, 12);

  await prisma.$transaction(async (tx) => {

    // --------------------------------------------------------
    // 01. Staff accounts
    // --------------------------------------------------------

    const staff = [
      {
        id: fixtureId(1),
        name: 'Demo Intake Staff',
        email: 'intake@example.com',
        role: UserRole.INTAKE_STAFF,
      },
      {
        id: fixtureId(2),
        name: 'Demo Coordinator',
        email: 'coordinator@example.com',
        role: UserRole.COORDINATOR,
      },
      {
        id: fixtureId(3),
        name: 'Demo Technician One',
        email: 'technician1@example.com',
        role: UserRole.TECHNICIAN,
      },
      {
        id: fixtureId(4),
        name: 'Demo Technician Two',
        email: 'technician2@example.com',
        role: UserRole.TECHNICIAN,
      },
    ];

    const users = [];

    for (const user of staff) {
      const record = await tx.user.upsert({
        where: { email: user.email },
        update: {},
        create: {
          ...user,
          passwordHash,
          isActive: true,
        },
      });

      users.push(record);
    }

    const [intake, coordinator, technician] = users;

    // --------------------------------------------------------
    // 02. Customers and primary contacts
    // --------------------------------------------------------

    const customers = [
      {
        id: fixtureId(11),
        name: 'Demo Customer Alpha',
      },
      {
        id: fixtureId(12),
        name: 'Demo Customer Beta',
      },
      {
        id: fixtureId(13),
        name: 'Demo Customer Gamma',
      },
    ];

    for (const [index, customer] of customers.entries()) {
      const existing = await tx.customer.findUnique({
        where: { id: customer.id },
      });

      if (!existing) {
        await tx.customer.create({
          data: {
            ...customer,
            ref: await nextCustomerReference(tx),
          },
        });
      }

      await tx.contact.upsert({
        where: { id: fixtureId(101 + index) },
        update: {},
        create: {
          id: fixtureId(101 + index),
          customerId: customer.id,
          name: `${customer.name} Primary Contact`,
          phone: phoneNumber(index + 1),
          email: `customer${index + 1}@example.com`,
          isPrimary: true,
        },
      });
    }

    // --------------------------------------------------------
    // 03. Service locations
    // --------------------------------------------------------

    const locations = [
      {
        id: fixtureId(21),
        customerId: fixtureId(11),
        label: 'Main Office',
        address: 'Demo Address 01',
      },
      {
        id: fixtureId(22),
        customerId: fixtureId(11),
        label: 'Branch Office',
        address: 'Demo Address 02',
      },
      {
        id: fixtureId(23),
        customerId: fixtureId(12),
        label: 'Service Centre',
        address: 'Demo Address 03',
      },
      {
        id: fixtureId(24),
        customerId: fixtureId(13),
        label: 'Main Location',
        address: 'Demo Address 04',
      },
    ];

    for (const [index, location] of locations.entries()) {
      await tx.serviceLocation.upsert({
        where: { id: location.id },
        update: {},
        create: location,
      });

      await tx.contact.upsert({
        where: { id: fixtureId(104 + index) },
        update: {},
        create: {
          id: fixtureId(104 + index),
          customerId: location.customerId,
          serviceLocationId: location.id,
          name: `${location.label} Contact`,
          phone: phoneNumber(index + 4),
          email: `location${index + 1}@example.com`,
          isPrimary: false,
        },
      });
    }

    // --------------------------------------------------------
    // 04. Service request fixtures
    // --------------------------------------------------------

    const requests = [
      {
        id: fixtureId(31),
        clientRequestId: fixtureId(901),
        customerId: fixtureId(11),
        serviceLocationId: fixtureId(21),
        category: 'Electrical',
        title: 'Electrical power inspection',
        description: 'Inspect the reported electrical fault.',
        priority: Priority.URGENT,
        status: RequestStatus.NEW,
        dueOffset: 1000,
      },
      {
        id: fixtureId(32),
        clientRequestId: fixtureId(902),
        customerId: fixtureId(11),
        serviceLocationId: fixtureId(22),
        category: 'IT Support',
        title: 'Network connectivity issue',
        description: 'Investigate network connectivity problems.',
        priority: Priority.NORMAL,
        status: RequestStatus.TRIAGED,
        dueOffset: 0,
      },
      {
        id: fixtureId(33),
        clientRequestId: fixtureId(903),
        customerId: fixtureId(12),
        serviceLocationId: fixtureId(23),
        category: 'Maintenance',
        title: 'Equipment maintenance',
        description: 'Perform routine equipment maintenance.',
        priority: Priority.LOW,
        status: RequestStatus.ASSIGNED,
        dueOffset: -1000,
      },
      {
        id: fixtureId(34),
        clientRequestId: fixtureId(904),
        customerId: fixtureId(13),
        serviceLocationId: fixtureId(24),
        category: 'Plumbing',
        title: 'Water supply repair',
        description: 'Repair the reported water supply issue.',
        priority: Priority.NORMAL,
        status: RequestStatus.CLOSED,
        dueOffset: -HOUR,
      },
    ];

    for (const fixture of requests) {
      const existing = await tx.request.findUnique({
        where: {
          clientRequestId: fixture.clientRequestId,
        },
      });

      // Preserve existing records when re-running the seed.
      if (existing) {
        continue;
      }

      const dueAt = new Date(
        DEMO_NOW.getTime() + fixture.dueOffset,
      );

      const createdAt = calculateCreatedAt(
        dueAt,
        fixture.priority,
      );

      const isAssigned =
        fixture.status === RequestStatus.ASSIGNED ||
        fixture.status === RequestStatus.CLOSED;

      const isClosed =
        fixture.status === RequestStatus.CLOSED;

      const resolvedAt = isClosed
        ? new Date(createdAt.getTime() + 3 * MINUTE)
        : null;

      const closedAt = isClosed
        ? new Date(createdAt.getTime() + 4 * MINUTE)
        : null;

      const resolutionNotes = isClosed
        ? 'Water supply issue repaired and verified.'
        : null;

      const requestInput = {
        customerId: fixture.customerId,
        serviceLocationId: fixture.serviceLocationId,
        category: fixture.category,
        title: fixture.title,
        description: fixture.description,
        priority: fixture.priority,
      };

      // ------------------------------------------------------
      // 05. Chronological request activity history
      // ------------------------------------------------------

      const events: Prisma.RequestEventCreateManyInput[] = [];

      events.push({
        requestId: fixture.id,
        actorId: intake.id,
        type: RequestEventType.CREATED,
        sequence: events.length + 1,
        toStatus: RequestStatus.NEW,
        occurredAt: createdAt,
      });

      if (fixture.status !== RequestStatus.NEW) {
        events.push({
          requestId: fixture.id,
          actorId: intake.id,
          type: RequestEventType.STATUS_CHANGED,
          sequence: events.length + 1,
          fromStatus: RequestStatus.NEW,
          toStatus: RequestStatus.TRIAGED,
          occurredAt: new Date(
            createdAt.getTime() + MINUTE,
          ),
          notes: 'Request reviewed and triaged.',
        });
      }

      if (isAssigned) {
        events.push({
          requestId: fixture.id,
          actorId: coordinator.id,
          type: RequestEventType.ASSIGNED,
          sequence: events.length + 1,
          fromStatus: RequestStatus.TRIAGED,
          toStatus: RequestStatus.ASSIGNED,
          newTechnicianId: technician.id,
          occurredAt: new Date(
            createdAt.getTime() + 2 * MINUTE,
          ),
          notes: 'Assigned to an eligible technician.',
        });
      }

      if (isClosed && resolvedAt && closedAt) {
        events.push({
          requestId: fixture.id,
          actorId: technician.id,
          type: RequestEventType.RESOLVED,
          sequence: events.length + 1,
          fromStatus: RequestStatus.ASSIGNED,
          toStatus: RequestStatus.RESOLVED,
          occurredAt: resolvedAt,
          notes: resolutionNotes,
        });

        events.push({
          requestId: fixture.id,
          actorId: coordinator.id,
          type: RequestEventType.CLOSED,
          sequence: events.length + 1,
          fromStatus: RequestStatus.RESOLVED,
          toStatus: RequestStatus.CLOSED,
          occurredAt: closedAt,
          notes: 'Resolution reviewed and request closed.',
        });
      }

      // ------------------------------------------------------
      // 06. Persist request and event history
      // ------------------------------------------------------

      await tx.request.create({
        data: {
          id: fixture.id,
          reference: await nextRequestReference(tx),
          clientRequestId: fixture.clientRequestId,
          creationFingerprint: fingerprint(requestInput),

          ...requestInput,

          createdById: intake.id,
          assignedTechnicianId: isAssigned
            ? technician.id
            : null,

          status: fixture.status,
          createdAt,
          dueAt,

          updatedAt: events[events.length - 1].occurredAt,

          resolutionNotes,
          resolvedAt,
          closedAt,

          version: events.length,
        },
      });

      await tx.requestEvent.createMany({
        data: events,
      });
    }
    }, {
    maxWait: 20000,
    timeout: 60000,
    });

  // ----------------------------------------------------------
  // 07. Display verification results
  // ----------------------------------------------------------

  const counts = {
    users: await prisma.user.count(),
    customers: await prisma.customer.count(),
    contacts: await prisma.contact.count(),
    locations: await prisma.serviceLocation.count(),
    requests: await prisma.request.count(),
    events: await prisma.requestEvent.count(),
  };

  console.log('Database seeding completed successfully.');
  console.table(counts);
  console.log('Demo clock:', DEMO_NOW.toISOString());
}

main()
  .catch((error) => {
    console.error('Database seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });