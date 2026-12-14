import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { requireCompanyId } from '../../../common/helpers/require-company-id';
import { User } from '../../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { RecruiterRoleGuard } from '../../company/guards/recruiter-role.guard';
import {
  InterviewExtensionRequestQueryDto,
  ReviewInterviewExtensionRequestDto,
} from '../dto/interview-extension-request.dto';
import { InterviewService } from '../services/interview.service';

@Controller('interviews')
@UseGuards(JwtAuthGuard, RecruiterRoleGuard)
export class InterviewController {
  constructor(private readonly interviewService: InterviewService) {}

  // Get All Interview Applications
  @Get('applications')
  getAllInterviewApplications(@User() user: JwtPayload) {
    return this.interviewService.getAllInterviewApplications(
      requireCompanyId(user),
    );
  }

  // Get Application Interview Report
  @Get('applications/:applicationId/report')
  getApplicationInterviewReport(
    @User() user: JwtPayload,
    @Param('applicationId', ParseUUIDPipe) applicationId: string,
  ) {
    return this.interviewService.getApplicationInterviewReport(
      requireCompanyId(user),
      applicationId,
    );
  }

  // Get Interview Results
  @Get('results')
  getInterviewResults(@User() user: JwtPayload) {
    return this.interviewService.getInterviewResults(requireCompanyId(user));
  }

  // Send Interview Invitation
  @Post(':id/invitations/send')
  sendInvitation(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) interviewId: string,
  ) {
    return this.interviewService.sendInvitation(
      requireCompanyId(user),
      interviewId,
    );
  }

  // Retry Failed Answer Processing
  @Post(':id/processing/retry')
  retryFailedAnswerProcessing(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) interviewId: string,
  ) {
    return this.interviewService.retryFailedAnswerProcessing(
      requireCompanyId(user),
      interviewId,
    );
  }

  // Get Invitation Extension Requests
  @Get('invitation-extension-requests')
  getInvitationExtensionRequests(
    @User() user: JwtPayload,
    @Query() query: InterviewExtensionRequestQueryDto,
  ) {
    return this.interviewService.getInvitationExtensionRequests(
      requireCompanyId(user),
      query,
    );
  }

  // Approve Invitation Extension Request
  @Post(':interviewId/invitation-extension-requests/:requestId/approve')
  approveInvitationExtensionRequest(
    @User() user: JwtPayload,
    @Param('interviewId', ParseUUIDPipe) interviewId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body() body: ReviewInterviewExtensionRequestDto,
  ) {
    return this.interviewService.approveInvitationExtensionRequest(
      requireCompanyId(user),
      user.sub,
      interviewId,
      requestId,
      body.decisionNote,
    );
  }

  // Reject Invitation Extension Request
  @Post(':interviewId/invitation-extension-requests/:requestId/reject')
  rejectInvitationExtensionRequest(
    @User() user: JwtPayload,
    @Param('interviewId', ParseUUIDPipe) interviewId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body() body: ReviewInterviewExtensionRequestDto,
  ) {
    return this.interviewService.rejectInvitationExtensionRequest(
      requireCompanyId(user),
      user.sub,
      interviewId,
      requestId,
      body.decisionNote,
    );
  }
}
