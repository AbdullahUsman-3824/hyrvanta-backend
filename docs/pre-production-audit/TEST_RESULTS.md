# Test Results

**Date:** 2026-12-14. Windows 11, Node (project version), Python 3.13 venv for the AI service.
Outputs were saved outside the repo and are summarized here. No secret values appear in them.

## Backend (`hyrvanta-backend`)

| Command | Baseline | After fixes |
|---|---|---|
| `npm ci --dry-run` | **Fail:** lockfile missing react@19.3.1, react-dom@19.3.1, scheduler@0.28.0 | Pass |
| `npx eslint "{src,apps,libs,test}/**/*.ts"` (no `--fix`) | Pass (exit 0) | Pass (exit 0) |
| `npx prettier --check "src/**/*.ts"` | Not recorded | 9 files flagged, all pre-existing and untouched by the audit (DTOs, `normalizer.ts`, `jwt-auth.guard.ts`, `evaluation.contract.ts`, `users.service.spec.ts`) |
| `npx tsc --noEmit` | Exit 2: 10 errors in `company.controller.spec`, `company.service.spec`, `jobs.service.spec`, `users.service.spec` | Same 10 errors, none new |
| `npx jest` | 7 suites failed, 4 passed; 17 tests failed, 24 passed | 7 suites failed, 9 passed; 17 tests failed, **50 passed**. The same 7 suites and 17 tests fail. |
| `npx nest build` | Pass | Pass |
| `npx prisma validate` | Pass | Pass |
| `npm audit --omit=dev` | 12 (1 critical, 9 high, 2 moderate) | 4 high (nodemailer; effect via prisma) |
| `git diff --check` | — | Clean |

### New regression tests (26)

| File | Tests | Covers |
|---|---|---|
| `src/common/security/origin-policy.spec.ts` | 8 | M1 CORS fail-closed, M2 CSRF origin guard |
| `src/modules/candidate/candidate.service.spec.ts` | 5 new | H1 company scoping (list, get, search, update, create) |
| `src/modules/candidate/candidate.controller.spec.ts` | 7 (rewritten) | H1 company id passed on every route; no-company recruiter refused |
| `src/modules/processing/processing.controller.spec.ts` | 4 | H2 ownership on reprocess, retry, status, retry-failed |
| `src/modules/application/application.controller.spec.ts` | 2 | H3 other-company apply refused; own company accepted |
| `src/modules/users/users.service.scope.spec.ts` | 2 | H4 users list scoping |
| `src/modules/users/users.controller.spec.ts` | 1 updated | H4 requester id passed |
| `src/common/constants/fastapi.constants.spec.ts` | 2 | H5 backend sends the AI key header |

## AI service (`hyrvanta-ai`)

| Command | Baseline | After fixes |
|---|---|---|
| `.venv/Scripts/python.exe -m pytest -q` | 70 passed, 1 skipped | **78 passed**, 1 skipped, 1 warning |

New: `tests/test_security.py` (8 tests): missing/wrong key → 401, correct key → passes auth, production without key → 503, development without key → passes, `/` stays public, IPv4-mapped loopback blocked, redirect to an internal host never requested.

## Frontend (`hyrvanta-frontend`) — not modified

| Command | Result |
|---|---|
| `npx eslint` | Pass: 0 errors, 4 unused-variable warnings |
| `npx tsc --noEmit` | Pass |
| `npx next build` | Pass |
| `npm audit --omit=dev` | 3: next (critical), postcss (high), sharp (high), all fixed by next@16.5.1 |

## Not run

| Check | Reason |
|---|---|
| `prisma migrate status` | The configured `DATABASE_URL` is a remote Supabase pooler that could not be confirmed as non-production |
| Backend e2e (`test/app.e2e-spec.ts`) | Needs a database (same reason) |
| Playwright / browser e2e | No suite in the repos and no authorized staging target |
| Gitleaks, Semgrep, Trivy | Not installed; installing tools was not approved |
| OWASP ZAP | No authorized local/staging target |
| pip-audit | Not installed in the AI venv |
| Load testing | Out of scope; never against production |
| Manual API authorization tests against a running server | No database available for a local server (see above); covered by unit tests only |
