import {
  BadRequestException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Express } from 'express';
import {
  RESUME_UPLOAD_OPTIONS,
  ResumeContentPipe,
} from '../../common/helpers/resume-upload';
import { ResumeService } from './resume.service';

@Controller('resume')
export class ResumeController {
  constructor(private readonly resumeService: ResumeService) {}

  // Parse Resume Preview
  @Post('parse')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('file', RESUME_UPLOAD_OPTIONS))
  async parseResume(@UploadedFile(ResumeContentPipe) file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.resumeService.parseResumePreview(file);
  }
}
