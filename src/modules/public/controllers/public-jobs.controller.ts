import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import { parseMultipartJson } from '../../../common/helpers/parse-multipart-json';
import {
  RESUME_UPLOAD_OPTIONS,
  ResumeContentPipe,
} from '../../../common/helpers/resume-upload';
import { PublicJobApplicationDto } from '../dto/public-job-application.dto';
import { PublicJobsQueryDto } from '../dto/public-jobs-query.dto';
import { PublicJobsService } from '../services/public-jobs.service';

@Controller('public/jobs')
export class PublicJobsController {
  constructor(private readonly publicJobsService: PublicJobsService) {}

  // Get All Public Jobs
  @Get()
  findAll(@Query() query: PublicJobsQueryDto) {
    return this.publicJobsService.findAll(query);
  }

  // Get Featured Jobs
  @Get('featured')
  findFeatured() {
    return this.publicJobsService.findFeatured();
  }

  // Get Public Job By Slug
  @Get(':jobSlug')
  findOne(@Param('jobSlug') jobSlug: string) {
    return this.publicJobsService.findOne(jobSlug);
  }

  // Get Similar Jobs
  @Get(':jobSlug/similar')
  findSimilar(@Param('jobSlug') jobSlug: string) {
    return this.publicJobsService.findSimilar(jobSlug);
  }

  // Apply To Job
  @Post(':jobSlug/apply')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file', RESUME_UPLOAD_OPTIONS))
  async applyWithParsedData(
    @Param('jobSlug') jobSlug: string,
    @UploadedFile(ResumeContentPipe) file: Express.Multer.File,
    @Body('data') rawData: string,
  ) {
    if (!file) {
      throw new BadRequestException('Resume file is required');
    }

    const dto = await parseMultipartJson(PublicJobApplicationDto, rawData);

    // jobId/companyId are never read from the client: the service resolves
    // them from jobSlug through a trusted DB lookup.
    return this.publicJobsService.applyToJobWithParsedData(jobSlug, dto, file);
  }
}
