import { BadRequestException } from '@nestjs/common';
import type { Express } from 'express';

export const ALLOWED_RESUME_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const MAX_RESUME_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

/**
 * Multer file filter that accepts only PDF, DOC and DOCX resumes.
 */
export const resumeFileFilter = (
  _req: unknown,
  file: Express.Multer.File,
  cb: (error: Error | null, acceptFile: boolean) => void,
) => {
  if (ALLOWED_RESUME_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new BadRequestException('Only PDF, DOC, and DOCX files are allowed'),
      false,
    );
  }
};

/**
 * Shared Multer options for every resume upload endpoint.
 */
export const RESUME_UPLOAD_OPTIONS = {
  limits: { fileSize: MAX_RESUME_FILE_SIZE },
  fileFilter: resumeFileFilter,
};
