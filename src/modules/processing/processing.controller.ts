import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { requireCompanyId } from '../../common/helpers/require-company-id';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { RecruiterRoleGuard } from '../company/guards/recruiter-role.guard';
import { ApplicationProcessingProducer } from './producers/application-processing.producer';
import { JobProcessingService } from './services/job-processing.service';

@Controller('processing')
@UseGuards(JwtAuthGuard, RecruiterRoleGuard)
export class ProcessingController {
  constructor(
    private readonly applicationProcessingProducer: ApplicationProcessingProducer,
    private readonly jobProcessingService: JobProcessingService,
  ) {}

  // Retry Application Processing
  @Post('applications/:id/retry')
  async retryApplication(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) applicationId: string,
  ) {
    await this.jobProcessingService.assertApplicationOwnedByCompany(
      requireCompanyId(user),
      applicationId,
    );
    return this.applicationProcessingProducer.retryApplication(applicationId);
  }

  // Retry Failed Applications For Job
  @Post('jobs/:jobId/retry-failed')
  async retryFailedForJob(
    @User() user: JwtPayload,
    @Param('jobId', ParseUUIDPipe) jobId: string,
  ) {
    await this.jobProcessingService.assertJobOwnedByCompany(
      requireCompanyId(user),
      jobId,
    );
    return this.applicationProcessingProducer.retryFailedApplicationsForJob(
      jobId,
    );
  }

  // Reprocess All Applications For Job
  @Post('jobs/:jobId/reprocess')
  async reprocessJob(
    @User() user: JwtPayload,
    @Param('jobId', ParseUUIDPipe) jobId: string,
  ) {
    await this.jobProcessingService.assertJobOwnedByCompany(
      requireCompanyId(user),
      jobId,
    );
    return this.applicationProcessingProducer.reprocessAllApplicationsForJob(
      jobId,
    );
  }

  // Get Job Processing Status
  @Get('jobs/:jobId/status')
  async jobStatus(
    @User() user: JwtPayload,
    @Param('jobId', ParseUUIDPipe) jobId: string,
  ) {
    await this.jobProcessingService.assertJobOwnedByCompany(
      requireCompanyId(user),
      jobId,
    );
    const status = await this.jobProcessingService.getStatusByJobId(jobId);

    if (status) {
      return status;
    }

    const created = await this.jobProcessingService.getOrCreate(jobId);

    return {
      jobId: created.jobId,
      jobProcessingId: created.id,
      status: created.status,
      currentTask: created.currentTask,
      progress: {
        total: created.totalApplications,
        completed: created.processedApplications,
        processing: Math.max(
          created.totalApplications -
            created.processedApplications -
            created.failedApplications,
          0,
        ),
        failed: created.failedApplications,
      },
      startedAt: created.startedAt,
      completedAt: created.completedAt,
      retryCount: created.retryCount,
      lastError: created.lastError,
    };
  }
}
