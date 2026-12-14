import type { NextFunction, Request, Response } from 'express';

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const normalizeOrigin = (value?: string): string =>
  (value ?? '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/\/+$/, '')
    .toLowerCase();

/**
 * Parses CORS_ORIGIN (comma-separated). Returns null when it is not set,
 * which means "allow any origin" and is only honoured outside production.
 */
export function parseAllowedOrigins(raw: string | undefined): string[] | null {
  if (!raw || !raw.trim()) {
    return null;
  }
  return raw
    .split(',')
    .map((origin) => normalizeOrigin(origin))
    .filter(Boolean);
}

export function isOriginAllowed(
  origin: string,
  allowedOrigins: string[] | null,
  isProduction: boolean,
): boolean {
  if (allowedOrigins === null) {
    // Without an allow-list, production refuses every cross-origin caller.
    return !isProduction;
  }
  return allowedOrigins.includes(normalizeOrigin(origin));
}

function originOfReferer(referer: string): string | null {
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

/**
 * CSRF defence for the cookie-based session: a state-changing request sent by
 * a browser always carries an Origin (or at least a Referer) header, so reject
 * those whose origin is not on the allow-list. Requests with neither header
 * come from non-browser clients (QStash, server-to-server) and are allowed.
 */
export function createCsrfOriginGuard(
  allowedOrigins: string[] | null,
  isProduction: boolean,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!UNSAFE_METHODS.has(req.method.toUpperCase())) {
      return next();
    }

    const origin = req.headers.origin;
    const referer = req.headers.referer;
    const requestOrigin =
      typeof origin === 'string'
        ? origin
        : typeof referer === 'string'
          ? originOfReferer(referer)
          : undefined;

    if (requestOrigin === undefined) {
      return next();
    }

    if (
      requestOrigin !== null &&
      isOriginAllowed(requestOrigin, allowedOrigins, isProduction)
    ) {
      return next();
    }

    return res.status(403).json({
      statusCode: 403,
      message: 'Request origin is not allowed',
      error: 'Forbidden',
    });
  };
}
