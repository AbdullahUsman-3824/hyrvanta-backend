import {
  BadRequestException,
  Body,
  ForbiddenException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import { parseMultipartJson } from '../../common/helpers/parse-multipart-json';
import { requireCompanyId } from '../../common/helpers/require-company-id';
import {
  RESUME_UPLOAD_OPTIONS,
  ResumeContentPipe,
} from '../../common/helpers/resume-upload';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { RecruiterRoleGuard } from '../company/guards/recruiter-role.guard';
import { ApplicationService } from './application.service';
import { ApplyWithParsedDto } from './dto/apply-with-parsed.dto';
import { BulkShortlistDto } from './dto/bulk-shortlist.dto';
import { FindHiredQueryDto } from './dto/find-hired-query.dto';
import { FindJobApplicationsQueryDto } from './dto/find-job-applications-query.dto';
import { HireApplicationDto } from './dto/hire-application.dto';
import { ShortlistListQueryDto } from './dto/shortlist-list-query.dto';
import { ShortlistTopDto } from './dto/shortlist-top.dto';
import { ShortlistingService } from './shortlisting.service';

@Controller('application')
@UseGuards(JwtAuthGuard, RecruiterRoleGuard)
export class ApplicationController {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly shortlistingService: ShortlistingService,
  ) {}

  // ─── Application ────────────────────────────────────────────────────

  // Create Application From Parsed Resume
  @Post('apply')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file', RESUME_UPLOAD_OPTIONS))
  async applyWithParsedData(
    @User() user: JwtPayload,
    @UploadedFile(ResumeContentPipe) file: Express.Multer.File,
    @Body('data') rawData: string,
  ) {
    if (!file) {
      throw new BadRequestException('Resume file is required');
    }

    const dto = await parseMultipartJson(ApplyWithParsedDto, rawData);

    if (dto.companyId !== requireCompanyId(user)) {
      throw new ForbiddenException(
        'You can only add applications to your own company',
      );
    }

    return this.applicationService.applyWithParsedData(dto, file);
  }

  // Bulk Import Resumes For Job
  @Post('jobs/:jobId/bulk')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseInterceptors(FilesInterceptor('files', 100, RESUME_UPLOAD_OPTIONS))
  bulkImport(
    @User() user: JwtPayload,
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @UploadedFiles(ResumeContentPipe) files: Express.Multer.File[],
  ) {
    if (!files?.length) {
      throw new BadRequestException('At least one file is required');
    }

    return this.applicationService.bulkImportResumes(
      jobId,
      requireCompanyId(user),
      files,
    );
  }

  // Get All Applications For Job
  @Get('jobs/:jobId')
  findAllByJob(
    @User() user: JwtPayload,
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @Query() query: FindJobApplicationsQueryDto,
  ) {
    return this.applicationService.findAllByJob(
      requireCompanyId(user),
      jobId,
      query,
    );
  }

  // Get Shortlisted Applications For Job
  @Get('jobs/:jobId/shortlisted')
  getShortlisted(
    @User() user: JwtPayload,
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @Query() query: ShortlistListQueryDto,
  ) {
    return this.applicationService.getShortlisted(
      requireCompanyId(user),
      jobId,
      query,
    );
  }

  // Get Rejected Applications For Job
  @Get('jobs/:jobId/rejected')
  getRejected(
    @User() user: JwtPayload,
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @Query() query: ShortlistListQueryDto,
  ) {
    return this.applicationService.getRejected(
      requireCompanyId(user),
      jobId,
      query,
    );
  }

  // Get Hired Applications
  @Get('hired')
  findHired(@User() user: JwtPayload, @Query() query: FindHiredQueryDto) {
    return this.applicationService.findHired(requireCompanyId(user), query);
  }

  // Get Application By ID
  @Get(':id')
  getApplication(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) applicationId: string,
  ) {
    return this.applicationService.getApplication(
      requireCompanyId(user),
      applicationId,
    );
  }

  // Hire Applicant
  @Post(':id/hire')
  @HttpCode(HttpStatus.OK)
  hireApplication(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: HireApplicationDto,
  ) {
    return this.applicationService.hireApplication(
      requireCompanyId(user),
      id,
      dto,
    );
  }

  // ─── Shortlist ──────────────────────────────────────────────────────

  // Shortlist Top Applicants
  @Post('jobs/:jobId/shortlist-top')
  @HttpCode(HttpStatus.OK)
  shortlistTop(
    @User() user: JwtPayload,
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @Body() dto: ShortlistTopDto,
  ) {
    return this.shortlistingService.shortlistTopN(jobId, dto.count, {
      auto: false,
      companyId: requireCompanyId(user),
    });
  }

  // Bulk Shortlist Applications
  @Post('jobs/:jobId/bulk-shortlist')
  @HttpCode(HttpStatus.OK)
  bulkShortlist(
    @User() user: JwtPayload,
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @Body() dto: BulkShortlistDto,
  ) {
    return this.shortlistingService.bulkShortlist(
      jobId,
      dto.applicationIds,
      requireCompanyId(user),
    );
  }

  // Finalize Shortlist
  @Post('jobs/:jobId/finalize-shortlist')
  @HttpCode(HttpStatus.OK)
  finalizeShortlist(
    @User() user: JwtPayload,
    @Param('jobId', ParseUUIDPipe) jobId: string,
  ) {
    return this.applicationService.finalizeShortlist(
      requireCompanyId(user),
      jobId,
    );
  }

  // Shortlist Application
  @Post(':id/shortlist')
  @HttpCode(HttpStatus.OK)
  shortlistOne(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.shortlistingService.shortlistOne(id, requireCompanyId(user));
  }

  // Remove Application From Shortlist
  @Post(':id/unshortlist')
  @HttpCode(HttpStatus.OK)
  unshortlistOne(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.shortlistingService.unshortlistOne(id, requireCompanyId(user));
  }
}
