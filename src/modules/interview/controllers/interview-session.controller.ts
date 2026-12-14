import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { InterviewSession } from '../decorators/interview-session.decorator';
import { SubmitInterviewAnswerDto } from '../dto/submit-interview-answer.dto';
import {
  InterviewSessionGuard,
  type InterviewSessionPayload,
} from '../guards/interview-session.guard';
import { PublicInterviewService } from '../services/public-interview.service';

@Controller('interviews')
@UseGuards(InterviewSessionGuard)
export class InterviewSessionController {
  constructor(
    private readonly publicInterviewService: PublicInterviewService,
  ) {}

  // Start Interview
  @Post(':id/start')
  start(
    @Param('id', ParseUUIDPipe) interviewId: string,
    @InterviewSession() session: InterviewSessionPayload,
  ) {
    return this.publicInterviewService.startInterview(interviewId, session.sub);
  }

  // Get Interview Session Info
  @Get(':id/session')
  getSessionInfo(
    @Param('id', ParseUUIDPipe) interviewId: string,
    @InterviewSession() session: InterviewSessionPayload,
  ) {
    return this.publicInterviewService.getSessionInfo(interviewId, session.sub);
  }

  // Get Next Interview Question
  @Get(':id/questions/next')
  nextQuestion(
    @Param('id', ParseUUIDPipe) interviewId: string,
    @InterviewSession() session: InterviewSessionPayload,
  ) {
    return this.publicInterviewService.getNextQuestion(
      interviewId,
      session.sub,
    );
  }

  // Generate Recording Upload URL
  @Post(':id/questions/:questionId/recording/upload-url')
  generateRecordingUploadUrl(
    @Param('id', ParseUUIDPipe) interviewId: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
    @InterviewSession() session: InterviewSessionPayload,
  ) {
    return this.publicInterviewService.generateRecordingUploadUrl(
      interviewId,
      questionId,
      session.sub,
    );
  }

  // Submit Interview Answer
  @Post(':id/questions/:questionId/answer')
  submitAnswer(
    @Param('id', ParseUUIDPipe) interviewId: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
    @Body() body: SubmitInterviewAnswerDto,
    @InterviewSession() session: InterviewSessionPayload,
  ) {
    return this.publicInterviewService.submitAnswer(
      interviewId,
      questionId,
      session.sub,
      body,
    );
  }
}
