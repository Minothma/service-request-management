import { randomUUID } from 'node:crypto';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

import { INestApplication, ValidationPipe } from '@nestjs/common';

import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { ClockService } from '../src/common/clock/clock.service';

import {
  Priority,
  RequestStatus,
  RequestEventType,
} from '../src/generated/prisma/enums';

import type { CreateRequestDto } from '../src/modules/requests/dto/create-request.dto';

import type { UpdateRequestStatusDto } from '../src/modules/requests/dto/update-request-status.dto';

jest.setTimeout(60000);

const DEMO_TIME = '2026-01-15T12:00:00.000Z';

function fixtureId(number: number): string {
  return `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
}

interface RequestView {
  id: string;
  reference: string;
  status: RequestStatus;
  version: number;
  overdue: boolean;
}

interface CreateResponse {
  request: RequestView;
  replayed: boolean;
}

interface QueueResponse {
  data: RequestView[];
  pagination: {
    total: number;
  };
}

describe('ServiceDesk acceptance criteria (E2E)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  let intake: string;
  let coordinator: string;
  let technicianOne: string;
  let technicianTwo: string;

  let now = new Date(DEMO_TIME);

  function api() {
    return request(app.getHttpServer());
  }

  async function login(email: string): Promise<string> {
    const password = process.env.SEED_PASSWORD;

    if (!password) {
      throw new Error('SEED_PASSWORD is required');
    }

    const response = await api().post('/auth/login').send({ email, password });

    expect(response.status).toBeGreaterThanOrEqual(200);
    expect(response.status).toBeLessThan(300);

    const body = response.body as {
      accessToken?: string;
    };

    if (!body.accessToken) {
      throw new Error(`Login failed for ${email}`);
    }

    return body.accessToken;
  }

  // ======================================================
  // Application setup
  // ======================================================

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ClockService)
      .useValue({
        now: () => new Date(now.getTime()),
      })
      .compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    prisma = app.get(PrismaService);

    const result = await prisma.$queryRaw<{ name: string }[]>`
      SELECT current_database() AS name
    `;

    expect(result[0].name).toBe('servicedesk_test');

    intake = await login('intake@example.com');
    coordinator = await login('coordinator@example.com');
    technicianOne = await login('technician1@example.com');
    technicianTwo = await login('technician2@example.com');
  });

  beforeEach(() => {
    now = new Date(DEMO_TIME);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  // ======================================================
  // Test helpers
  // ======================================================

  function payload(
    locationId = fixtureId(21),
    priority: Priority = Priority.NORMAL,
  ): CreateRequestDto {
    return {
      clientRequestId: randomUUID(),
      customerId: fixtureId(11),
      serviceLocationId: locationId,
      category: 'Equipment Maintenance',
      title: 'Automated E2E inspection',
      description: 'ServiceDesk acceptance test request.',
      priority,
    };
  }

  function submit(input: CreateRequestDto) {
    return api()
      .post('/requests')
      .set('Authorization', `Bearer ${intake}`)
      .send(input);
  }

  async function create(input = payload()): Promise<RequestView> {
    const response = await submit(input).expect(201);
    const body = response.body as CreateResponse;

    expect(body.replayed).toBe(false);
    expect(body.request.status).toBe(RequestStatus.NEW);
    expect(body.request.version).toBe(1);

    return body.request;
  }

  function change(token: string, id: string, input: UpdateRequestStatusDto) {
    return api()
      .patch(`/requests/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send(input);
  }

  async function counts() {
    return {
      requests: await prisma.request.count(),
      events: await prisma.requestEvent.count(),
    };
  }

  async function snapshot(id: string) {
    return {
      request: await prisma.request.findUniqueOrThrow({
        where: { id },
      }),
      events: await prisma.requestEvent.findMany({
        where: { requestId: id },
        orderBy: { sequence: 'asc' },
      }),
    };
  }

  async function rejectChange(
    token: string,
    id: string,
    input: UpdateRequestStatusDto,
    status: number,
  ) {
    const before = await snapshot(id);

    await change(token, id, input).expect(status);

    expect(await snapshot(id)).toEqual(before);
  }

  async function detail(id: string): Promise<RequestView> {
    const response = await api()
      .get(`/requests/${id}`)
      .set('Authorization', `Bearer ${intake}`)
      .expect(200);

    return response.body as RequestView;
  }

  async function queue(
    reference: string,
    token: string,
    overdueOnly = false,
  ): Promise<QueueResponse> {
    const response = await api()
      .get('/requests')
      .set('Authorization', `Bearer ${token}`)
      .query({
        search: reference,
        ...(overdueOnly ? { overdue: 'true' } : {}),
      })
      .expect(200);

    return response.body as QueueResponse;
  }

  // ======================================================
  // Smoke test
  // ======================================================

  it('SMOKE-01: API is available', async () => {
    await api().get('/').expect(200).expect('Hello World!');
  });

  // ======================================================
  // AC-01: Customer and service location ownership
  // ======================================================

  describe('AC-01: Customer location ownership', () => {
    it('AC01-01: creates separate requests for two customer locations', async () => {
      const before = await counts();

      const first = await create(payload(fixtureId(21)));
      const second = await create(payload(fixtureId(22)));

      expect(first.id).not.toBe(second.id);
      expect(first.reference).not.toBe(second.reference);

      const firstRecord = await snapshot(first.id);
      const secondRecord = await snapshot(second.id);

      expect(firstRecord.request.customerId).toBe(fixtureId(11));
      expect(secondRecord.request.customerId).toBe(fixtureId(11));

      expect(firstRecord.request.serviceLocationId).toBe(fixtureId(21));
      expect(secondRecord.request.serviceLocationId).toBe(fixtureId(22));

      expect(firstRecord.events).toHaveLength(1);
      expect(secondRecord.events).toHaveLength(1);

      const after = await counts();

      expect(after.requests).toBe(before.requests + 2);
      expect(after.events).toBe(before.events + 2);
    });

    it('AC01-02: rejects cross-customer locations without partial changes', async () => {
      const before = await counts();
      const input = payload(fixtureId(23));

      const response = await submit(input);

      expect([400, 404, 409]).toContain(response.status);

      expect(JSON.stringify(response.body)).toMatch(/location|customer/i);

      expect(
        await prisma.request.count({
          where: { clientRequestId: input.clientRequestId },
        }),
      ).toBe(0);

      expect(await counts()).toEqual(before);
    });
  });

  // ======================================================
  // AC-02: Assignment, authorization and closure
  // ======================================================

  describe('AC-02: Request lifecycle', () => {
    it('AC02-01: enforces lifecycle roles, mandatory notes and audit history', async () => {
      const created = await create(payload(fixtureId(21), Priority.URGENT));

      const id = created.id;

      // Reject premature closure.

      await rejectChange(
        coordinator,
        id,
        {
          status: RequestStatus.CLOSED,
          version: 1,
          notes: 'Premature closure.',
        },
        409,
      );

      // Triage.

      await change(intake, id, {
        status: RequestStatus.TRIAGED,
        version: 1,
        notes: 'Request reviewed.',
      }).expect(200);

      // Assignment.

      await change(coordinator, id, {
        status: RequestStatus.ASSIGNED,
        version: 2,
        assignedTechnicianId: fixtureId(3),
        notes: 'Technician assigned.',
      }).expect(200);

      // Reassignment.

      await change(coordinator, id, {
        status: RequestStatus.ASSIGNED,
        version: 3,
        assignedTechnicianId: fixtureId(4),
        notes: 'Reassigned for availability.',
      }).expect(200);

      expect((await queue(created.reference, technicianOne)).data).toHaveLength(
        0,
      );

      expect((await queue(created.reference, technicianTwo)).data).toHaveLength(
        1,
      );

      // Reject resolution by previous technician.

      await rejectChange(
        technicianOne,
        id,
        {
          status: RequestStatus.RESOLVED,
          version: 4,
          resolutionNotes: 'Unauthorized resolution.',
        },
        403,
      );

      // Record progress.

      await api()
        .post(`/requests/${id}/progress`)
        .set('Authorization', `Bearer ${technicianTwo}`)
        .send({
          version: 4,
          notes: 'Equipment inspected.',
        })
        .expect(200);

      // Reject resolution without notes.

      await rejectChange(
        technicianTwo,
        id,
        {
          status: RequestStatus.RESOLVED,
          version: 5,
        },
        400,
      );

      // Move time past the deadline.

      const assigned = await snapshot(id);
      now = new Date(assigned.request.dueAt.getTime() + 1);

      expect((await detail(id)).overdue).toBe(true);

      expect((await queue(created.reference, intake, true)).data).toHaveLength(
        1,
      );

      // Resolve.

      await change(technicianTwo, id, {
        status: RequestStatus.RESOLVED,
        version: 5,
        resolutionNotes: 'Equipment repaired and tested.',
      }).expect(200);

      const resolved = await snapshot(id);

      expect(resolved.request.status).toBe(RequestStatus.RESOLVED);
      expect(resolved.request.resolutionNotes).toBe(
        'Equipment repaired and tested.',
      );
      expect(resolved.request.resolvedAt?.getTime()).toBe(now.getTime());

      expect((await detail(id)).overdue).toBe(false);

      expect((await queue(created.reference, intake, true)).data).toHaveLength(
        0,
      );

      // Reject closure by technician.

      await rejectChange(
        technicianTwo,
        id,
        {
          status: RequestStatus.CLOSED,
          version: 6,
          notes: 'Unauthorized closure.',
        },
        403,
      );

      // Reject closure without notes.

      await rejectChange(
        coordinator,
        id,
        {
          status: RequestStatus.CLOSED,
          version: 6,
        },
        400,
      );

      // Authorized closure.

      await change(coordinator, id, {
        status: RequestStatus.CLOSED,
        version: 6,
        notes: 'Resolution reviewed and confirmed.',
      }).expect(200);

      const completed = await snapshot(id);

      expect(completed.request.status).toBe(RequestStatus.CLOSED);
      expect(completed.request.version).toBe(7);
      expect(completed.request.closedAt).not.toBeNull();
      expect(completed.request.assignedTechnicianId).toBe(fixtureId(4));

      expect((await detail(id)).overdue).toBe(false);

      expect((await queue(created.reference, intake, true)).data).toHaveLength(
        0,
      );

      expect(completed.events.map((event) => event.sequence)).toEqual([
        1, 2, 3, 4, 5, 6, 7,
      ]);

      expect(completed.events.map((event) => event.type)).toEqual([
        RequestEventType.CREATED,
        RequestEventType.STATUS_CHANGED,
        RequestEventType.ASSIGNED,
        RequestEventType.REASSIGNED,
        RequestEventType.PROGRESS_RECORDED,
        RequestEventType.RESOLVED,
        RequestEventType.CLOSED,
      ]);
    });
  });

  // ======================================================
  // AC-03: SLA and overdue boundaries
  // ======================================================

  describe('AC-03: SLA and overdue filtering', () => {
    it.each([
      { priority: Priority.URGENT, hours: 4 },
      { priority: Priority.NORMAL, hours: 24 },
      { priority: Priority.LOW, hours: 72 },
    ])(
      'AC03-01: persists a $hours-hour SLA for $priority',
      async ({ priority, hours }) => {
        const created = await create(payload(fixtureId(21), priority));

        const record = await snapshot(created.id);

        expect(record.request.createdAt.getTime()).toBe(now.getTime());

        expect(record.request.dueAt.getTime()).toBe(
          now.getTime() + hours * 60 * 60 * 1000,
        );
      },
    );

    it('AC03-02: verifies before, equal and after due time', async () => {
      const seeded = await prisma.request.findUniqueOrThrow({
        where: { id: fixtureId(32) },
      });

      const scenarios = [
        { offset: -1, overdue: false },
        { offset: 0, overdue: false },
        { offset: 1, overdue: true },
      ];

      for (const scenario of scenarios) {
        now = new Date(seeded.dueAt.getTime() + scenario.offset);

        expect((await detail(seeded.id)).overdue).toBe(scenario.overdue);

        const result = await queue(seeded.reference, intake, true);
        const expectedCount = scenario.overdue ? 1 : 0;

        expect(result.data).toHaveLength(expectedCount);
        expect(result.pagination.total).toBe(expectedCount);
      }
    });

    it('AC03-03: excludes already closed requests from overdue results', async () => {
      const seeded = await prisma.request.findUniqueOrThrow({
        where: { id: fixtureId(34) },
      });

      expect(seeded.status).toBe(RequestStatus.CLOSED);
      expect(seeded.dueAt.getTime()).toBeLessThan(now.getTime());
      expect((await detail(seeded.id)).overdue).toBe(false);

      expect((await queue(seeded.reference, intake, true)).data).toHaveLength(
        0,
      );
    });
  });

  // ======================================================
  // AC-04: Idempotency and concurrency
  // ======================================================

  describe('AC-04: Idempotent creation', () => {
    it('AC04-01: replays identical submissions and rejects changed payloads', async () => {
      const before = await counts();
      const input = payload();

      const created = await create(input);
      const original = await snapshot(created.id);

      const response = await submit(input).expect(200);
      const replay = response.body as CreateResponse;

      expect(replay.replayed).toBe(true);
      expect(replay.request.id).toBe(created.id);
      expect(replay.request.reference).toBe(created.reference);
      expect(await snapshot(created.id)).toEqual(original);

      await submit({
        ...input,
        title: 'Different title',
      }).expect(409);

      expect(await snapshot(created.id)).toEqual(original);

      expect(
        await prisma.request.count({
          where: { clientRequestId: input.clientRequestId },
        }),
      ).toBe(1);

      const after = await counts();

      expect(after.requests).toBe(before.requests + 1);
      expect(after.events).toBe(before.events + 1);
    });

    it('AC04-02: creates only one request from concurrent submissions', async () => {
      const before = await counts();
      const input = payload();

      const [first, second] = await Promise.all([submit(input), submit(input)]);

      expect([first.status, second.status].sort((a, b) => a - b)).toEqual([
        200, 201,
      ]);

      const firstBody = first.body as CreateResponse;
      const secondBody = second.body as CreateResponse;

      expect(firstBody.request.id).toBe(secondBody.request.id);
      expect(firstBody.request.reference).toBe(secondBody.request.reference);

      expect(firstBody.replayed).not.toBe(secondBody.replayed);

      expect(
        await prisma.request.count({
          where: { clientRequestId: input.clientRequestId },
        }),
      ).toBe(1);

      const persisted = await snapshot(firstBody.request.id);

      expect(persisted.events).toHaveLength(1);
      expect(persisted.events[0].type).toBe(RequestEventType.CREATED);

      const after = await counts();

      expect(after.requests).toBe(before.requests + 1);
      expect(after.events).toBe(before.events + 1);
    });
  });
});
