import {
  Body,
  Controller,
  HttpStatus,
  Logger,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { Receiver } from '@upstash/qstash';
import type { Request, Response } from 'express';
import type {
  AnswerEvaluationJobData,
  AnswerTranscriptionJobData,
  ApplicationTaskJobData,
  JobWideTaskJobData,
  QuestionGenerationJobData,
} from './interfaces/job-data.interface';
import { ProcessingExecutorService } from './services/processing-executor.service';

@Controller('worker')
export class WorkerController {
  private readonly logger = new Logger(WorkerController.name);
  private receiver: Receiver | null = null;

  constructor(private readonly executor: ProcessingExecutorService) {
    if (process.env.QSTASH_CURRENT_SIGNING_KEY) {
      this.receiver = new Receiver({
        currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY,
        nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY!,
      });
    }
  }

  // Run Resume Parse Task
  @Post('resume-parse')
  resumeParse(
    @Req() req: Request,
    @Body() body: ApplicationTaskJobData,
    @Res() res: Response,
  ) {
    return this.runTask(req, res, 'resume-parse failed', () =>
      this.executor.runResumeParse(body),
    );
  }

  // Run Resume Analysis Task
  @Post('resume-analysis')
  resumeAnalysis(
    @Req() req: Request,
    @Body() body: ApplicationTaskJobData,
    @Res() res: Response,
  ) {
    return this.runTask(req, res, 'resume-analysis failed', () =>
      this.executor.runResumeAnalysis(body),
    );
  }

  // Run Ranking Task
  @Post('ranking')
  ranking(
    @Req() req: Request,
    @Body() body: JobWideTaskJobData,
    @Res() res: Response,
  ) {
    return this.runTask(req, res, 'ranking failed', () =>
      this.executor.runRanking(body),
    );
  }

  // Run Shortlisting Task
  @Post('shortlisting')
  shortlisting(
    @Req() req: Request,
    @Body() body: JobWideTaskJobData,
    @Res() res: Response,
  ) {
    return this.runTask(req, res, 'shortlisting failed', () =>
      this.executor.runShortlisting(body),
    );
  }

  // Run Close Job Task
  @Post('close-job')
  closeJob(
    @Req() req: Request,
    @Body() body: { jobId: string },
    @Res() res: Response,
  ) {
    // RANKING_NOT_READY surfaces as a 500, so QStash retries the close.
    return this.runTask(req, res, `close-job failed for ${body.jobId}`, () =>
      this.executor.runCloseJob(body),
    );
  }

  // Run Question Generation Task
  @Post('generate-questions')
  generateQuestions(
    @Req() req: Request,
    @Body() body: QuestionGenerationJobData,
    @Res() res: Response,
  ) {
    return this.runTask(req, res, 'generate-questions failed', () =>
      this.executor.runQuestionGeneration(body),
    );
  }

  // Run Answer Transcription Task
  @Post('transcribe-answer')
  transcribeAnswer(
    @Req() req: Request,
    @Body() body: AnswerTranscriptionJobData,
    @Res() res: Response,
  ) {
    return this.runTask(req, res, 'transcribe-answer failed', () =>
      this.executor.runAnswerTranscription(body),
    );
  }

  // Run Answer Evaluation Task
  @Post('evaluate-answer')
  evaluateAnswer(
    @Req() req: Request,
    @Body() body: AnswerEvaluationJobData,
    @Res() res: Response,
  ) {
    return this.runTask(req, res, 'evaluate-answer failed', () =>
      this.executor.runAnswerEvaluation(body),
    );
  }

  /**
   * Verifies the QStash signature, runs the task and writes the response.
   * Failures return 500 so QStash retries the delivery.
   */
  private async runTask(
    req: Request,
    res: Response,
    failureMessage: string,
    task: () => Promise<unknown>,
  ) {
    if (!(await this.verify(req))) {
      return res
        .status(HttpStatus.UNAUTHORIZED)
        .json({ error: 'Invalid signature' });
    }

    try {
      const result = await task();
      return res.status(HttpStatus.OK).json(result);
    } catch (error) {
      this.logger.warn(failureMessage, error);
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        error: error instanceof Error ? error.message : 'Failed',
      });
    }
  }

  private async verify(req: Request): Promise<boolean> {
    if (!this.receiver) {
      // Without signing keys only local development may skip verification.
      if (process.env.NODE_ENV === 'production') {
        this.logger.error(
          'QSTASH_CURRENT_SIGNING_KEY is not set; rejecting worker request',
        );
        return false;
      }
      return true;
    }

    try {
      return await this.receiver.verify({
        signature: req.headers['upstash-signature'] as string,
        body: JSON.stringify(req.body),
      });
    } catch (err) {
      this.logger.error('QStash signature verification failed', err);
      return false;
    }
  }
}
