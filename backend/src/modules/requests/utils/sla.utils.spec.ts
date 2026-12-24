import { describe, it, expect } from '@jest/globals';

import {
  Priority,
  RequestStatus,
} from '../../../generated/prisma/enums';

import {
  calculateDueAt,
  isOverdue,
} from './sla.utils';

// ========================================================
// 01. SLA due time calculation tests
// ========================================================

describe('calculateDueAt', () => {
  const createdAt = new Date(
    '2026-01-15T12:00:00.000Z',
  );

  it('should calculate a 4-hour SLA for URGENT priority', () => {
    const dueAt = calculateDueAt(
      createdAt,
      Priority.URGENT,
    );

    expect(dueAt.toISOString()).toBe(
      '2026-01-15T16:00:00.000Z',
    );
  });

  it('should calculate a 24-hour SLA for NORMAL priority', () => {
    const dueAt = calculateDueAt(
      createdAt,
      Priority.NORMAL,
    );

    expect(dueAt.toISOString()).toBe(
      '2026-01-16T12:00:00.000Z',
    );
  });

  it('should calculate a 72-hour SLA for LOW priority', () => {
    const dueAt = calculateDueAt(
      createdAt,
      Priority.LOW,
    );

    expect(dueAt.toISOString()).toBe(
      '2026-01-18T12:00:00.000Z',
    );
  });

  it('should not modify the original creation timestamp', () => {
    const originalTimestamp = createdAt.getTime();

    calculateDueAt(createdAt, Priority.URGENT);

    expect(createdAt.getTime()).toBe(
      originalTimestamp,
    );
  });
});

// ========================================================
// 02. Overdue boundary tests
// ========================================================

describe('isOverdue', () => {
  const dueAt = new Date(
    '2026-01-15T12:00:00.000Z',
  );

  const beforeDue = new Date(
    dueAt.getTime() - 1,
  );

  const exactlyDue = new Date(
    dueAt.getTime(),
  );

  const afterDue = new Date(
    dueAt.getTime() + 1,
  );

  // ======================================================
  // 03. Active request status tests
  // ======================================================

  describe.each([
    RequestStatus.NEW,
    RequestStatus.TRIAGED,
    RequestStatus.ASSIGNED,
  ])('%s request', (status) => {
    it('should not be overdue 1 millisecond before the due time', () => {
      expect(
        isOverdue(status, dueAt, beforeDue),
      ).toBe(false);
    });

    it('should not be overdue exactly at the due time', () => {
      expect(
        isOverdue(status, dueAt, exactlyDue),
      ).toBe(false);
    });

    it('should be overdue 1 millisecond after the due time', () => {
      expect(
        isOverdue(status, dueAt, afterDue),
      ).toBe(true);
    });
  });

  // ======================================================
  // 04. Completed request status tests
  // ======================================================

  describe.each([
    RequestStatus.RESOLVED,
    RequestStatus.CLOSED,
  ])('%s request', (status) => {
    it('should not be overdue before the due time', () => {
      expect(
        isOverdue(status, dueAt, beforeDue),
      ).toBe(false);
    });

    it('should not be overdue exactly at the due time', () => {
      expect(
        isOverdue(status, dueAt, exactlyDue),
      ).toBe(false);
    });

    it('should not be overdue after the due time', () => {
      expect(
        isOverdue(status, dueAt, afterDue),
      ).toBe(false);
    });
  });
});