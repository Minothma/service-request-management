import {
  Priority,
  RequestStatus,
} from '../../../generated/prisma/enums';

const SLA_HOURS: Record<Priority, number> = {
  [Priority.URGENT]: 4,
  [Priority.NORMAL]: 24,
  [Priority.LOW]: 72,
};

const HOUR_IN_MS = 60 * 60 * 1000;

export function calculateDueAt(
  createdAt: Date,
  priority: Priority,
): Date {
  return new Date(
    createdAt.getTime() +
      SLA_HOURS[priority] * HOUR_IN_MS,
  );
}

export function isOverdue(
  status: RequestStatus,
  dueAt: Date,
  now: Date,
): boolean {
  if (
    status === RequestStatus.RESOLVED ||
    status === RequestStatus.CLOSED
  ) {
    return false;
  }

  return now.getTime() > dueAt.getTime();
}