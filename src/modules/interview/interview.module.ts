import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RecruiterRoleGuard } from '../company/guards/recruiter-role.guard';
import { DatabaseModule } from '../../database/database.module';
import { InterviewService } from './services/interview.service';
import { InterviewQuestionService } from './services/interview-question.service';
import { PublicInterviewService } from './services/public-interview.service';
import { InterviewController } from './controllers/interview.controller';
import { PublicInterviewController } from './controllers/public-interview.controller';
import { InterviewSessionController } from './controllers/interview-session.controller';
import { InterviewSessionGuard } from './guards/interview-session.guard';
import { UsersModule } from '../users/users.module';
import { ProcessingModule } from '../processing/processing.module';
import { InterviewTranscriptionService } from './services/interview-transcription.service';
import { InterviewEvaluationService } from './services/interview-evaluation.service';
import { QStashModule } from '../../common/infrastructure/qstash/qstash.module';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    UsersModule,
    // Rate limiting for public OTP endpoints.
    ProcessingModule,
    QStashModule,
  ],
  controllers: [
    InterviewController,
    PublicInterviewController,
    InterviewSessionController,
  ],
  providers: [
    InterviewService,
    InterviewQuestionService,
    PublicInterviewService,
    InterviewTranscriptionService,
    InterviewEvaluationService,
    RecruiterRoleGuard,
    InterviewSessionGuard,
  ],
  exports: [InterviewService, InterviewQuestionService, InterviewSessionGuard],
})
export class InterviewModule {}
