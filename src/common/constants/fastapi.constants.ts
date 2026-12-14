import { requireEnvUrl } from '../helpers/env';

export const FASTAPI_BASE_URL = `${requireEnvUrl('FASTAPI_URL')}/api/v1`;

/** Header carrying the shared secret the AI service checks on every call. */
export const FASTAPI_INTERNAL_API_KEY_HEADER = 'X-Internal-Api-Key';

/**
 * Default headers for calls to the AI service. FASTAPI_INTERNAL_API_KEY must
 * match INTERNAL_API_KEY in the AI service; the AI service refuses requests
 * without it in production.
 */
export function fastApiDefaultHeaders(
  key = process.env.FASTAPI_INTERNAL_API_KEY,
): Record<string, string> {
  const trimmed = key?.trim();
  return trimmed ? { [FASTAPI_INTERNAL_API_KEY_HEADER]: trimmed } : {};
}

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
