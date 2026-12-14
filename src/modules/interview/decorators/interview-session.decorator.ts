import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { InterviewSessionPayload } from '../guards/interview-session.guard';

type InterviewSessionRequest = Request & {
  interviewSession?: InterviewSessionPayload;
};

/**
 * Reads the interview session payload that InterviewSessionGuard attaches to
 * the request.
 */
export const InterviewSession = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<InterviewSessionRequest>().interviewSession,
);
