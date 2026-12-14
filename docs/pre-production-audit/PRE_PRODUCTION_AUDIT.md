# Pre-Production Audit — Hyrvanta

**Date:** 2026-12-14
**Scope:** `hyrvanta-backend` (NestJS 11 / Prisma 7 / PostgreSQL, commit `275caa7`), `hyrvanta-ai` (FastAPI / Python 3.13, commit `b24420b`), `hyrvanta-frontend` (Next.js 16.1.6 / React 19, commit `48dccd4`).
**Mode:** audit + fix. All changes are uncommitted in the working trees. No commits, pushes, deployments or migrations were made.

## Release decision: **BLOCKED**

The release is blocked by:

1. **H6 (open):** auth OTPs (email verification, password reset) have no per-account attempt limit. A per-IP throttle now limits guessing, but this does not stop an attacker who rotates IPs. The proper fix needs a schema migration, which this audit is not allowed to apply.
2. **H7 (open):** the frontend uses `next@16.1.6`, which has a **critical** advisory. The fix is `next@16.5.1`, outside the pinned version, and needs owner approval and a regression pass.
3. **Deployment prerequisite:** the AI service now refuses unauthenticated calls in production. `INTERNAL_API_KEY` (AI project) and `FASTAPI_INTERNAL_API_KEY` (backend project) must be set to the same secret in Vercel before or with this release. Without them, all resume parsing, ranking and interview AI features fail.
4. **Owner confirmations:** backups and restore, monitoring, migration status of the production database, and environment isolation of local development (the local `.env` points to a remote Supabase database and the production AI service). See `RELEASE_CHECKLIST.md`.

## Findings summary

| Severity | Found | Fixed | Mitigated / partial | Open |
|---|---|---|---|---|
| Critical | 0 | 0 | 0 | 0 |
| High | 7 | 5 | 1 (H6) | 1 (H7) |
| Medium | 9 | 4 | 1 (M7) | 4 |
| Low / Info | 14 | 0 | 0 | 14 |

The Next.js advisory is rated critical by npm. It is recorded as **High (H7)** because its exploitability depends on which Next.js features the app uses, and that was not verified. Treat it as a blocker either way.

## Fixed in this audit

- **H1:** candidate data was readable and editable by any recruiter from any company. All `/candidate` routes are now scoped to the recruiter's company, including nested applications and resumes.
- **H2:** processing routes (`retry`, `retry-failed`, `reprocess`, `status`) did not check ownership. They now return 404 for another company's job or application.
- **H3:** `POST /application/apply` could add an application to another company, or link a job to the wrong company. Both are now refused.
- **H4:** `GET /users` returned every account's email and phone. It now returns only the requester's company members.
- **H5:** the AI service had no authentication and spent paid Groq credits for anyone. It now requires the `X-Internal-Api-Key` header, which the backend sends. API docs are off in production.
- **M1:** CORS allowed every origin, with credentials, when `CORS_ORIGIN` was unset. It now refuses in production.
- **M2:** there was no CSRF protection with a `SameSite=None` cookie. Unsafe methods from a disallowed `Origin`/`Referer` now get a 403.
- **M3:** the AI media download could follow redirects to internal hosts. Every hop is now checked, and the IPv4-mapped and `0.0.0.0/8` ranges are blocked.
- **M6:** `npm ci` failed because of lockfile drift. It is now in sync.
- **M7 (partial):** `npm audit fix` without `--force` removed 8 of 12 production advisories in the backend.
- **H6 (mitigation):** per-IP throttles on `register`, `verify-email`, `resend-otp`, `login`, `forgot-password` and `reset-password`.

## Test matrix

| Check | Baseline | After |
|---|---|---|
| Backend ESLint | pass | pass |
| Backend `tsc --noEmit` | 10 errors in 4 spec files | same 10 errors, no new ones |
| Backend Jest | 17 failed / 24 passed (7 suites failing) | 17 failed / 50 passed (same 7 suites) |
| Backend `nest build` | pass | pass |
| Backend `prisma validate` | pass | pass |
| Backend `npm ci --dry-run` | **fail** (lockfile drift) | pass |
| Backend `npm audit --omit=dev` | 12 (1 critical, 9 high, 2 moderate) | 4 high |
| AI pytest | 70 passed, 1 skipped | 78 passed, 1 skipped |
| Frontend ESLint | 0 errors, 4 warnings | unchanged (not modified) |
| Frontend `tsc` | pass | unchanged |
| Frontend `next build` | pass | unchanged |
| Frontend `npm audit --omit=dev` | 3 (1 critical, 2 high) | unchanged |

Details: `TEST_RESULTS.md`.

## Unresolved risks

- H6, H7 (see above).
- M4: the skills catalogue is global, so any recruiter can edit or delete skills used by every company.
- M5: the throttler uses in-memory storage, so limits do not hold across serverless instances.
- M7: backend `nodemailer` (8.x, fix is 10.x) and `prisma` (via `effect`) advisories need major upgrades.
- M8: the frontend stores the signup password in plaintext in `sessionStorage`.
- M9: the 17 pre-existing failing backend unit tests, and the 10 type errors in spec files, mean these suites give no protection.
- Not run: secret scanning, SAST, container scanning, DAST, browser e2e, database migration status. See `TEST_RESULTS.md`.

## API behaviour changes the owner should know about

- `/candidate/*` now only returns candidates who applied to the recruiter's company. `POST /candidate` returns **409** when the email belongs to a candidate outside the company.
- `GET /users` now returns only the requester's company members.
- Processing routes return **404** for jobs and applications of other companies.
- `POST /application/apply` returns **403** when `companyId` is not the recruiter's company, and **400** when the job does not belong to that company.
- Auth endpoints have tighter per-IP throttles (3–10 per minute), so users get **429** sooner.
- Cross-site unsafe requests (POST/PUT/PATCH/DELETE) from origins not in `CORS_ORIGIN` get **403**. In production, `CORS_ORIGIN` must list the frontend origin.

The frontend does not call any of the restricted routes in a way these changes break (checked against `constants/api.ts` and its callers). This was not checked in a running browser.

This report is not a certification. A passing build and clean scanners do not prove the system is secure.
