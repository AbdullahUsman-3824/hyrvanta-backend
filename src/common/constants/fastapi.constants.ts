import { requireEnvUrl } from '../helpers/env';

export const FASTAPI_BASE_URL = `${requireEnvUrl('FASTAPI_URL')}/api/v1`;

export const FASTAPI_ENDPOINTS = {
  RESUME: {
    PARSE: '/resume/parse',
  },
  RANKING: {
    RANK: '/rank',
  },
  INTERVIEW: {
    GENERATE_QUESTIONS: '/interview/generate-questions',
    TRANSCRIBE: '/interview/transcribe',
    EVALUATE: '/interview/evaluate',
  },
} as const;
