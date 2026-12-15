import { JobStatus, Prisma } from '@prisma/client';

/**
 * A job is active when it is published (OPEN) and its application deadline
 * has not passed. A job with no deadline stays active while it is OPEN.
 * The deadline is a date, so a job whose deadline is today is still active.
 */
export function activeJobWhere(companyId: string): Prisma.JobWhereInput {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  return {
    companyId,
    status: JobStatus.OPEN,
    OR: [
      { applicationDeadline: null },
      { applicationDeadline: { gte: startOfToday } },
    ],
  };
}
