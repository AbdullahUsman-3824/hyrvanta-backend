# Bug and Reliability Audit

**Date:** 2026-12-14

Security-relevant bugs (H1–H4: missing tenant scoping, H3: job/company mismatch accepted) are described in `SECURITY_AUDIT.md`. This file covers functional and reliability findings.

## B1 — Recruiter apply accepted a job from another company · High · **Fixed**
- **Where:** `application.service.ts` `ensureJobAndCompanyExist`.
- **Evidence:** the method loaded the job and company separately and only checked that each existed. An application could reference job X of company A while being filed under company B, which corrupts counts, ranking and shortlist data.
- **Fix:** it now also checks `job.companyId === companyId` (400 otherwise).
- **Test:** `application.controller.spec.ts`, plus the controller-level ownership check.

## B2 — Lockfile out of sync · Medium · **Fixed**
- **Evidence:** `npm ci --dry-run` failed: `react@19.3.1`, `react-dom@19.3.1`, `scheduler@0.28.0` were missing from `package-lock.json`. A clean CI or Vercel install could fail or resolve differently from local.
- **Fix:** `npm audit fix` (without `--force`) regenerated the lockfile. `npm ci --dry-run` now passes. `package.json` is unchanged.

## B3 — Seventeen failing unit tests, ten type errors in specs · Medium · **Open (pre-existing)**
These were failing before the audit and fail the same way after it. They give no protection for the modules they cover.

| Suite | Cause |
|---|---|
| `users.service.spec.ts` | imports `../database/database.service` (wrong path) |
| `company.service.spec.ts` | imports `../../users/users.service` (wrong path) |
| `company.controller.spec.ts` (2) | expectations use an older controller signature |
| `jobs.controller.spec.ts` (4) | expectations use an older controller signature |
| `jobs.service.spec.ts` (9) | test module setup missing providers; 5 type errors |
| `database.service.spec.ts` (1) | needs a database connection/env |
| `ranking.service.spec.ts` (1) | missing provider in the test module |

**Recommendation:** fix the import paths and providers, and update expectations to the current signatures. Run `tsc` on spec files in CI.

## B4 — Worker signature checked against re-serialized body · Low · **Needs verification**
`worker.controller.ts` verifies the QStash signature over `JSON.stringify(req.body)` instead of the raw request bytes. If QStash's body formatting differs (key order, whitespace, unicode escaping), valid messages could be rejected. Not reproduced. Verify with a real QStash message in staging; if it fails, verify against the raw body.

## B5 — Deactivated users can still log in · Low · **Open**
`LocalStrategy` does not check whether the user is active. `RecruiterRoleGuard` blocks most routes afterwards, but `/auth/session`, `/profile` and `/users/:id` still work.

## B6 — Throttler registered inside `InterviewModule` · Info · **Open**
The global `APP_GUARD` is declared in `InterviewModule`, though it applies to every route. Moving it to `AppModule` would make the global effect obvious. No behaviour change.

## B7 — Tooling side effect of the dependency fix · Info · **Handled**
`npm audit fix` upgraded `typescript-eslint` 8.57 → 8.76 (inside the existing `^` range). The newer rule flagged redundant type assertions in five files, which were removed with `eslint --fix`. In `resume.service.ts`, three Prisma `Json` casts were needed by `tsc`; they were restored as `as unknown as Prisma.InputJsonValue`. No runtime behaviour changed.

## Functional areas reviewed without findings worth reporting
- Public job and company listing, pagination and slug lookup.
- Public apply flow: `jobId`/`companyId` come from the slug, never the client; deadline check (410).
- Interview OTP flow: attempt limit (5), expiry, session cookie guard.
- Shortlisting, hiring and finalisation routes are company-scoped.

## Not covered
- Browser e2e of critical journeys (signup → job → public apply → shortlist → interview): **Not run**, no Playwright suite and no authorized staging target.
- Backend e2e (`test/app.e2e-spec.ts`): **Not run**, needs a database; the only configured one is a remote Supabase instance that could not be confirmed as non-production.
