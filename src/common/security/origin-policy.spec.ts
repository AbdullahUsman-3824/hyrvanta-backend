import type { NextFunction, Request, Response } from 'express';
import {
  createCsrfOriginGuard,
  isOriginAllowed,
  parseAllowedOrigins,
} from './origin-policy';

const ALLOWED = parseAllowedOrigins(
  'https://hyrvanta.example.com, http://localhost:3000/',
);

function run(
  guard: ReturnType<typeof createCsrfOriginGuard>,
  method: string,
  headers: Record<string, string>,
) {
  const next = jest.fn() as NextFunction;
  const json = jest.fn();
  const status = jest.fn(() => ({ json }));
  const res = { status } as unknown as Response;
  guard({ method, headers } as unknown as Request, res, next);
  return { next, status };
}

describe('origin policy', () => {
  it('normalizes the configured allow-list', () => {
    expect(ALLOWED).toEqual([
      'https://hyrvanta.example.com',
      'http://localhost:3000',
    ]);
  });

  it('refuses every cross-origin caller in production without an allow-list', () => {
    expect(isOriginAllowed('https://evil.example', null, true)).toBe(false);
    expect(isOriginAllowed('https://evil.example', null, false)).toBe(true);
  });

  it('allows only listed origins', () => {
    expect(isOriginAllowed('https://hyrvanta.example.com', ALLOWED, true)).toBe(
      true,
    );
    expect(isOriginAllowed('https://evil.example', ALLOWED, true)).toBe(false);
  });

  describe('CSRF origin guard', () => {
    const guard = createCsrfOriginGuard(ALLOWED, true);

    it('blocks a cross-site form POST from another origin', () => {
      const { next, status } = run(guard, 'POST', {
        origin: 'https://evil.example',
      });
      expect(next).not.toHaveBeenCalled();
      expect(status).toHaveBeenCalledWith(403);
    });

    it('blocks an unsafe request whose only hint is a foreign Referer', () => {
      const { next, status } = run(guard, 'DELETE', {
        referer: 'https://evil.example/page',
      });
      expect(next).not.toHaveBeenCalled();
      expect(status).toHaveBeenCalledWith(403);
    });

    it('allows the frontend origin', () => {
      const { next } = run(guard, 'PATCH', {
        origin: 'https://hyrvanta.example.com',
      });
      expect(next).toHaveBeenCalled();
    });

    it('allows server-to-server calls without Origin or Referer', () => {
      const { next } = run(guard, 'POST', {});
      expect(next).toHaveBeenCalled();
    });

    it('never blocks safe methods', () => {
      const { next } = run(guard, 'GET', { origin: 'https://evil.example' });
      expect(next).toHaveBeenCalled();
    });
  });
});
