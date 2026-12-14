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
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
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
  createCandidate(@Body() dto: CreateCandidateDto) {
    return this.candidateService.createCandidate(dto);
  }

  // Get All Candidates For Recruiter
  @Get()
  findAllRecruiterView() {
    return this.candidateService.findAllRecruiterView();
  }

  // Search Candidate By Email
  @Get('search')
  findByEmail(@Query('email') email?: string) {
    return this.candidateService.findByEmail(email);
  }

  // Get Candidate By ID For Recruiter
  @Get(':id')
  getCandidateRecruiterView(@Param('id', ParseUUIDPipe) id: string) {
    return this.candidateService.getCandidateRecruiterView(id);
  }

  // Update Candidate
  @Patch(':id')
  updateCandidate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCandidateDto,
  ) {
    return this.candidateService.updateCandidate(id, dto);
  }

  // Get Candidate Profile
  @Get(':id/profile')
  getCandidateProfile(@Param('id', ParseUUIDPipe) id: string) {
    return this.candidateService.getCandidateProfile(id);
  }
}
