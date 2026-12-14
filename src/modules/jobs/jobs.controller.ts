import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { RecruiterRoleGuard } from '../company/guards/recruiter-role.guard';
import { CreateJobDto } from './dto/create-job.dto';
import { FindJobsQueryDto } from './dto/find-jobs-query.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { JobsService } from './jobs.service';

@Controller('jobs')
@UseGuards(JwtAuthGuard, RecruiterRoleGuard)
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  // Create Job
  @Post()
  create(@User() user: JwtPayload, @Body() dto: CreateJobDto) {
    return this.jobsService.create(user.sub, user.companyId, dto);
  }

  // Get All Jobs
  @Get()
  findAll(@User() user: JwtPayload, @Query() query: FindJobsQueryDto) {
    return this.jobsService.findAll(user.sub, user.companyId, query);
  }

  // Get Job Titles
  @Get('titles')
  findTitles(@User() user: JwtPayload) {
    return this.jobsService.findTitles(user.sub, user.companyId);
  }

  // Get Job By ID
  @Get(':id')
  findOne(@User() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.jobsService.findOne(user.sub, user.companyId, id);
  }

  // Update Job
  @Patch(':id')
  update(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateJobDto,
  ) {
    return this.jobsService.update(user.sub, user.companyId, id, dto);
  }

  // Get Job Summary
  @Get(':id/summary')
  getSummary(@User() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.jobsService.getSummary(user.sub, user.companyId, id);
  }

  // Close Job
  @Post(':id/close')
  closeJob(@User() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.jobsService.closeJob(user.sub, user.companyId, id);
  }
}
