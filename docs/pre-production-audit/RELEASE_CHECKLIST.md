# Release Checklist

**Date:** 2026-12-14
Legend: ✅ done and verified · ❌ failed / blocking · ⏳ not run · 👤 owner confirmation required

## Blocking items

- ❌ **H6:** per-account OTP attempt limit for `verify-email` and `reset-password` (needs a schema migration and approval).
- ❌ **H7:** upgrade frontend `next` 16.1.6 → 16.5.1 or later, then lint, build and smoke-test.
- 👤 Set `INTERNAL_API_KEY` (AI project) and `FASTAPI_INTERNAL_API_KEY` (backend project) to the **same** random secret in Vercel, and deploy both together. Without it, every AI feature fails in production with 503.
- 👤 Set `CORS_ORIGIN` in the backend production env to the exact frontend origin(s). With it unset, browsers get CORS errors and unsafe requests get 403.

## Code and build

- ✅ Backend lint, build, Prisma schema validation pass.
- ✅ Backend lockfile in sync (`npm ci --dry-run` passes).
- ✅ No new type errors or test failures compared with the baseline.
- ❌ 17 pre-existing backend unit tests fail; 10 type errors in spec files (B3).
- ✅ AI tests: 78 passed.
- ✅ Frontend lint (0 errors), type-check and build pass.
- ⏳ Browser e2e of critical journeys.
- ⏳ Backend e2e against a test database.

## Security

- ✅ H1–H5, M1–M3 fixed with regression tests.
- ❌ H6 open (mitigated by per-IP throttle only).
- ❌ H7 open.
- ⚠️ Backend dependencies: 4 high advisories remain (nodemailer, effect via prisma), need major upgrades.
- ⏳ Secret scan of git history (Gitleaks), SAST (Semgrep), Trivy, ZAP.
- 👤 Confirm `QSTASH_CURRENT_SIGNING_KEY` and `QSTASH_NEXT_SIGNING_KEY` are set in production (worker routes reject requests otherwise).
- 👤 Confirm `JWT_SECRET` in production is long and random and differs from development.
- 👤 Decide on M4 (global skills catalogue), M5 (shared throttler storage), M8 (signup password in sessionStorage).
- 👤 Consider adding security headers (helmet) (L1).

## Database

- ✅ `prisma validate` passes.
- ⏳ `prisma migrate status` against production: not run (environment not confirmed).
- 👤 Confirm all migrations are applied in production and no pending migration contains destructive SQL.
- 👤 Confirm automated backups are enabled in Supabase and that a restore has been tested.
- 👤 Confirm the production database user is not the Supabase superuser, and that the local development `.env` does not point at the production database (L10).

## Configuration

- 👤 `NODE_ENV=production` in the backend Vercel project (enables the fail-closed CORS, CSRF and worker checks).
- 👤 `APP_ENV=production` and `APP_DEBUG=false` in the AI project (turns off API docs and enforces the key).
- 👤 `ALLOWED_MEDIA_HOSTS` in the AI project set to the storage host(s) that serve interview media.
- 👤 `FASTAPI_URL` and `CLIENT_URL` point to production hosts.
- 👤 HTTPS-only domains; cookie `Secure` works only over HTTPS.

## Operations

- 👤 Error tracking and alerting (none found in code).
- 👤 Uptime/health monitoring for backend and AI service.
- 👤 Rollback procedure: previous Vercel deployment promoted for all three projects; note that the AI key change must be rolled back together.
- 👤 Incident owner and support contact.

## Deployment order (suggested)

1. Generate one random secret. Set it as `INTERNAL_API_KEY` in the AI project and `FASTAPI_INTERNAL_API_KEY` in the backend project.
2. Confirm `CORS_ORIGIN`, `NODE_ENV`, QStash keys in the backend; `APP_ENV`, `APP_DEBUG`, `ALLOWED_MEDIA_HOSTS` in the AI project.
3. Deploy the backend first (it sends the key; the old AI service ignores it), then the AI service.
4. Smoke-test: login, create job, public apply with resume (exercises AI parse), shortlist, interview link and OTP.
