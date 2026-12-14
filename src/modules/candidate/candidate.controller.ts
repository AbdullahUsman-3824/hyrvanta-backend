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
import { requireCompanyId } from '../../common/helpers/require-company-id';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { RecruiterRoleGuard } from '../company/guards/recruiter-role.guard';
import { CandidateService } from './candidate.service';
import { CreateCandidateDto } from './dto/create-candidate.dto';
import { UpdateCandidateDto } from './dto/update-candidate.dto';

@Controller('candidate')
@UseGuards(JwtAuthGuard, RecruiterRoleGuard)
export class CandidateController {
  constructor(private readonly candidateService: CandidateService) {}

  // Create Candidate
  @Post()
  createCandidate(@User() user: JwtPayload, @Body() dto: CreateCandidateDto) {
    return this.candidateService.createCandidateForCompany(
      requireCompanyId(user),
      dto,
    );
  }

  // Get All Candidates For Recruiter
  @Get()
  findAllRecruiterView(@User() user: JwtPayload) {
    return this.candidateService.findAllRecruiterView(requireCompanyId(user));
  }

  // Search Candidate By Email
  @Get('search')
  findByEmail(@User() user: JwtPayload, @Query('email') email?: string) {
    return this.candidateService.findByEmailForCompany(
      requireCompanyId(user),
      email,
    );
  }

  // Get Candidate By ID For Recruiter
  @Get(':id')
  getCandidateRecruiterView(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.candidateService.getCandidateRecruiterView(
      requireCompanyId(user),
      id,
    );
  }

  // Update Candidate
  @Patch(':id')
  updateCandidate(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCandidateDto,
  ) {
    return this.candidateService.updateCandidateForCompany(
      requireCompanyId(user),
      id,
      dto,
    );
  }

  // Get Candidate Profile
  @Get(':id/profile')
  getCandidateProfile(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.candidateService.getCandidateProfile(
      requireCompanyId(user),
      id,
    );
  }
}
