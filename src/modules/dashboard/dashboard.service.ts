import { Injectable } from '@nestjs/common';
import { ApplicationStatus, JobStatus, Prisma } from '@prisma/client';
import { DatabaseService } from '../../database/database.service';
import { activeJobWhere } from '../../common/helpers/active-job';

const RECENT_APPLICATIONS_LIMIT = 6;
const ACTIVE_JOB_POSTS_LIMIT = 4;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface RecruiterDashboardStats {
  activeJobs: number;
  totalJobs: number;
  totalApplicants: number;
  newApplicantsToday: number;
  shortlisted: number;
  interviewing: number;
  hired: number;
  avgDaysToHire: number | null;
}

export interface RecruiterDashboardRecentApplication {
  id: string;
  candidateName: string;
  jobId: string;
  jobTitle: string;
  matchScore: number | null;
  status: ApplicationStatus;
  appliedAt: Date;
}

export interface RecruiterDashboardActiveJob {
  id: string;
  title: string;
  status: JobStatus;
  applications: number;
}

export interface RecruiterDashboardResponse {
  stats: RecruiterDashboardStats;
  activeJobPosts: RecruiterDashboardActiveJob[];
  recentApplications: RecruiterDashboardRecentApplication[];
}

@Injectable()
export class DashboardService {
  constructor(private readonly db: DatabaseService) {}

  // ==========================================
  // CONTROLLER METHODS
  // ==========================================

  // GET /dashboard/recruiter
  async getRecruiterDashboard(
    companyId: string,
  ): Promise<RecruiterDashboardResponse> {
    const [stats, recent, activeJobPosts] = await Promise.all([
      this.getHiringStats(companyId),
      this.db.application.findMany({
        where: { companyId },
        orderBy: { appliedAt: 'desc' },
        take: RECENT_APPLICATIONS_LIMIT,
        select: {
          id: true,
          status: true,
          matchScore: true,
          appliedAt: true,
          candidate: { select: { fullName: true } },
          job: { select: { id: true, title: true } },
        },
      }),
      this.db.job.findMany({
        where: activeJobWhere(companyId),
        orderBy: { createdAt: 'desc' },
        take: ACTIVE_JOB_POSTS_LIMIT,
        select: {
          id: true,
          title: true,
          status: true,
          _count: { select: { applications: true } },
        },
      }),
    ]);

    return {
      stats,
      activeJobPosts: activeJobPosts.map((job) => ({
        id: job.id,
        title: job.title,
        status: job.status,
        applications: job._count.applications,
      })),
      recentApplications: recent.map((application) => ({
        id: application.id,
        candidateName: application.candidate.fullName,
        jobId: application.job.id,
        jobTitle: application.job.title,
        matchScore: application.matchScore,
        status: application.status,
        appliedAt: application.appliedAt,
      })),
    };
  }

  // ==========================================
  // CROSS-MODULE METHODS
  // ==========================================

  // Hiring Totals For A Company, Shared With The Company Profile
  async getHiringStats(companyId: string): Promise<RecruiterDashboardStats> {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      activeJobs,
      totalJobs,
      statusCounts,
      newApplicantsToday,
      avgDaysToHire,
    ] = await Promise.all([
      this.db.job.count({ where: activeJobWhere(companyId) }),
      this.db.job.count({ where: { companyId } }),
      this.db.application.groupBy({
        by: ['status'],
        where: { companyId },
        _count: { _all: true },
      }),
      this.db.application.count({
        where: { companyId, appliedAt: { gte: startOfToday } },
      }),
      this.getAverageDaysToHire(companyId),
    ]);

    const countFor = (status: ApplicationStatus) =>
      statusCounts.find((row) => row.status === status)?._count._all ?? 0;

    return {
      activeJobs,
      totalJobs,
      totalApplicants: statusCounts.reduce(
        (total, row) => total + row._count._all,
        0,
      ),
      newApplicantsToday,
      shortlisted: countFor(ApplicationStatus.SHORTLISTED),
      interviewing: countFor(ApplicationStatus.INTERVIEW),
      hired: countFor(ApplicationStatus.HIRED),
      avgDaysToHire,
    };
  }

  // ==========================================
  // PRIVATE HELPER METHODS
  // ==========================================

  // Average Days From Application To Hire, Rounded To One Decimal
  private async getAverageDaysToHire(
    companyId: string,
  ): Promise<number | null> {
    const rows = await this.db.$queryRaw<{ avg_ms: number | null }[]>(
      Prisma.sql`
        SELECT AVG(EXTRACT(EPOCH FROM (hired_at - applied_at)) * 1000)::float AS avg_ms
        FROM applications
        WHERE company_id = ${companyId}::uuid
          AND status = 'HIRED'
          AND hired_at IS NOT NULL
      `,
    );

    const avgMs = rows[0]?.avg_ms;
    if (avgMs === null || avgMs === undefined) return null;
    return Math.round((avgMs / MS_PER_DAY) * 10) / 10;
  }
}
