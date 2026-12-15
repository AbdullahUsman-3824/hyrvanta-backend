import {
  BadRequestException,
  Injectable,
  type PipeTransform,
} from '@nestjs/common';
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

// The first bytes each allowed type must start with. The client-sent MIME
// type is only a claim; these bytes are what the file actually is.
const RESUME_SIGNATURES: Record<string, number[]> = {
  'application/pdf': [0x25, 0x50, 0x44, 0x46, 0x2d], // %PDF-
  'application/msword': [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1], // OLE2
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
    0x50, 0x4b, 0x03, 0x04, // ZIP
  ],
};

const hasResumeSignature = (file: Express.Multer.File): boolean => {
  const signature = RESUME_SIGNATURES[file.mimetype];
  const buffer = file.buffer;

  if (!signature || !buffer || buffer.length < signature.length) {
    return false;
  }

  return signature.every((byte, index) => buffer[index] === byte);
};

/**
 * Rejects uploaded resumes whose content does not match their declared type.
 * Use on `@UploadedFile()` or `@UploadedFiles()` next to RESUME_UPLOAD_OPTIONS.
 */
@Injectable()
export class ResumeContentPipe implements PipeTransform {
  transform<T extends Express.Multer.File | Express.Multer.File[] | undefined>(
    value: T,
  ): T {
    const files = Array.isArray(value) ? value : value ? [value] : [];

    for (const file of files) {
      if (!hasResumeSignature(file)) {
        throw new BadRequestException(
          `${file.originalname} is not a valid PDF, DOC, or DOCX file`,
        );
      }
    }

    return value;
  }
}
