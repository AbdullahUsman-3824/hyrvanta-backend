# Security Audit

**Date:** 2026-12-14. No secret values are reproduced in this report.

## Threat model in brief

- **Actors:** an anonymous internet user; an authenticated recruiter of company A acting against company B (signup is open, so anyone can become a recruiter); a candidate with an interview link; a QStash worker caller.
- **Assets:** candidate PII (names, emails, phones, resumes, interview recordings), company data, user accounts, paid AI credits (Groq), outbound email.
- **Trust boundaries:** browser ↔ backend (JWT cookie `SameSite=None; Secure`), backend ↔ AI service (now a shared key), QStash ↔ backend worker routes (signature), backend ↔ Supabase.

## Findings

### H1 — Candidate data not scoped to a company · High · **Fixed**
- **Where:** `src/modules/candidate/candidate.service.ts`, `candidate.controller.ts`.
- **Issue:** `GET /candidate`, `/candidate/search`, `/candidate/:id`, `/candidate/:id/profile` and `PATCH /candidate/:id` had no company filter. Nested `applications` and `resumes` included every company's records. With open signup, anyone could read and edit all candidate PII.
- **Fix:** company-scoped service methods (`candidateCompanyScope`, `candidateRecruiterSelectFor`, `candidateProfileSelectFor`); the controller passes `requireCompanyId(user)`. Candidates outside the company return 404; `POST` with another company's candidate email returns 409 without revealing the record. Internal callers keep the unscoped methods.
- **Tests:** `candidate.service.spec.ts` (`company scoping` block, 5 tests), `candidate.controller.spec.ts` (7 tests).

### H2 — Processing routes IDOR · High · **Fixed**
- **Where:** `src/modules/processing/processing.controller.ts`, `services/job-processing.service.ts`.
- **Issue:** `POST /processing/applications/:id/retry`, `POST /processing/jobs/:jobId/retry-failed`, `POST /processing/jobs/:jobId/reprocess`, `GET /processing/jobs/:jobId/status` took ids only. Any recruiter could trigger paid AI reprocessing for another company and read its status.
- **Fix:** `assertJobOwnedByCompany` / `assertApplicationOwnedByCompany` run before every action (404 otherwise).
- **Tests:** `processing.controller.spec.ts` (4 tests).

### H3 — Cross-company application injection · High · **Fixed**
- **Where:** `application.controller.ts` `applyWithParsedData`, `application.service.ts` `ensureJobAndCompanyExist`.
- **Issue:** the recruiter apply route trusted `companyId` and `jobId` from the body and only checked that both existed.
- **Fix:** 403 when `companyId` is not the recruiter's company; 400 when the job does not belong to that company (this also protects the public apply path).
- **Tests:** `application.controller.spec.ts` (2 tests).

### H4 — `GET /users` lists every account · High · **Fixed**
- **Where:** `users.service.ts` `findAll`, `users.controller.ts`.
- **Issue:** any logged-in account received every user's email and phone.
- **Fix:** returns only members of the requester's company, or only the requester when they have no company.
- **Tests:** `users.service.scope.spec.ts` (2), `users.controller.spec.ts`.

### H5 — AI service has no authentication · High · **Fixed (deployment step required)**
- **Where:** `hyrvanta-ai/main.py`, `app/core/security.py`, `app/core/config.py`; backend `fastapi.constants.ts`, `fastapi.module.ts`.
- **Issue:** the public AI service accepted any request, spending Groq credits and processing arbitrary media. Swagger docs were reachable when debug was on.
- **Fix:** all `/api/v1` routers require `X-Internal-Api-Key` (constant-time compare). With no key configured it returns 503 in production and passes in development. Docs are off in production. The backend sends the header from `FASTAPI_INTERNAL_API_KEY`.
- **Required:** set the same random secret as `INTERNAL_API_KEY` (AI) and `FASTAPI_INTERNAL_API_KEY` (backend) in both Vercel projects.
- **Tests:** `tests/test_security.py` (6 auth tests), `fastapi.constants.spec.ts` (2).

### H6 — Auth OTP brute force · High · **Fixed (2026-12-15)**
- **Fix:** after 5 wrong guesses the code is deleted and the user must request a new one (`AuthService.recordFailedOtpAttempt`). The counter is per server instance, but deleting the code holds across instances.
- **Where:** `auth.service.ts` verify-email and reset-password.
- **Issue:** 6-digit OTP, 10-minute TTL, no per-account attempt counter. Interview OTPs already limit attempts to 5; auth OTPs do not.
- **Mitigation:** per-IP `@Throttle` on `register` (5/min), `verify-email` (5/min), `resend-otp` (3/min), `login` (10/min), `forgot-password` (3/min), `reset-password` (5/min).
- **Remaining:** an attacker rotating IPs can still guess. The throttler is also in memory (M5).
- **Recommended fix (needs a migration):** add an attempt counter on the OTP record and invalidate the OTP after 5 failed attempts, as the interview flow does.

### H7 — Next.js critical advisory · High (npm: critical) · **Fixed (2026-12-15)**
- **Fix:** `next` and `eslint-config-next` pinned to `16.5.1`; frontend `npm audit --omit=dev` reports 0 vulnerabilities.
- **Where:** `hyrvanta-frontend/package.json` (`next` pinned to `16.1.6`). `postcss` and `sharp` advisories come through Next.
- **Fix:** upgrade to `next@16.5.1` or later, then run lint, build and a smoke test. It is outside the pinned version, so it needs owner approval. Exploitability for this app was not verified.

### M1 — CORS fails open · Medium · **Fixed**
- **Where:** `src/main.ts`, `src/common/security/origin-policy.ts`.
- **Issue:** with `CORS_ORIGIN` unset, any origin was allowed with credentials.
- **Fix:** in production, an unset list allows no browser origin and logs an error at startup. Development keeps the old behaviour.
- **Tests:** `origin-policy.spec.ts`.

### M2 — CSRF on cookie-authenticated routes · Medium · **Fixed**
- **Issue:** the cookie is `SameSite=None`, the urlencoded parser is on, and there was no origin check, so a cross-site form could POST with the victim's cookie.
- **Fix:** middleware rejects POST/PUT/PATCH/DELETE whose `Origin` (or `Referer`) is not allowed. Requests without either header (QStash, server calls) pass; those do not carry a browser cookie.
- **Tests:** `origin-policy.spec.ts` (5 CSRF tests).

### M3 — AI SSRF via redirects · Medium · **Fixed**
- **Where:** `hyrvanta-ai/app/services/media_processor.py`.
- **Fix:** every redirect hop is checked with `_assert_safe_url`; `0.0.0.0/8` and `::ffff:0:0/96` added to the blocked networks.
- **Tests:** `test_security.py` (2 tests).

### M4 — Global skills catalogue · Medium · **Fixed (2026-12-15)**
Renaming or deleting a skill is refused when another company's job uses it (`SkillsService.assertNotSharedWithOtherCompanies`). Creating skills stays open to recruiters.
Any recruiter can create, update or delete skills shared by all companies. Options: make skills read-only for recruiters and add an admin role, or make skills per-company.

### M5 — In-memory throttler storage · Medium · **Open**
On Vercel serverless, each instance has its own counters, so limits are weaker than configured. Use a shared store (for example Redis/Upstash) for `ThrottlerModule`.

### M7 — Vulnerable dependencies · Medium · **Partially fixed (nodemailer upgraded to 10.6.7 on 2026-12-15; `effect` via prisma remains)**
- **Backend:** `npm audit fix` (no `--force`) fixed axios, body-parser, follow-redirects, form-data, js-yaml, multer, ws, proxy-addr, valibot.
- **Remaining (production):** `nodemailer` ≤10.1.3 (fix is 10.x, major) and `effect` via `prisma`/`@prisma/config` (npm suggests a downgrade to prisma 6, which is not acceptable). The app does not use nodemailer's `raw` option or address-list parsing of untrusted input in the reviewed code; upgrade anyway.
- **Frontend:** see H7.

### M8 — Signup password in sessionStorage · Medium · **Fixed (2026-12-15)**
Signup keeps only the email; `POST /auth/verify-email` now sets the session cookie, so the password is never stored or re-sent.
`components/auth/SignupForm.tsx` stores the plaintext password under `PENDING_SIGNUP_KEY` so it can resend after OTP, and logs the response with `console.log`. Any XSS on the origin can read it. Recommended: keep only the email, and have the backend resend the OTP without needing the password.

### M9 — Failing unit tests · Medium (reliability) · **Open**
See `BUG_AUDIT.md`.

### Low / informational (open)

| # | Finding | Where |
|---|---|---|
| L1 | **Fixed:** `helmet()` in `main.ts` | `main.ts` |
| L2 | **Mostly fixed:** forgot-password, resend-otp, verify and reset give the same answer for unknown emails; login reveals "not verified" only after a correct password. Register still says "Email is already registered". | `auth.service.ts` |
| L3 | **Fixed:** login refuses inactive accounts, and `JwtAuthGuard` refuses tokens of inactive or deleted accounts | `auth.service.ts`, `jwt-auth.guard.ts` |
| L4 | **Fixed:** DTO accepts only fullName, phone, isActive; password change has its own route that checks the current password | `users/dto/update-user.dto.ts` |
| L5 | **Fixed (escapeHtml):** Unescaped values in HTML email templates (`companyName`, `jobTitle`, `jobLocation`, `salaryRange`, `candidateName`) | `mail.service.ts` |
| L6 | **Fixed:** `ResumeContentPipe` checks PDF/DOC/DOCX signatures | `common/helpers/resume-upload.ts` |
| L7 | AI resume upload reads the whole file without a size limit | `hyrvanta-ai` resume route |
| L8 | **Fixed:** generic message to clients, details only in logs | `fastapi.service.ts` `handleError` |
| L9 | Worker signature verified against `JSON.stringify(req.body)` rather than the raw body (reliability; needs verification) | `worker.controller.ts` |
| L10 | Local dev `.env` points to a remote Supabase database and the production AI service | `.env` (values not shown) |
| L11 | **Fixed:** email handed over in sessionStorage | frontend |
| L12 | **Partly fixed:** tokens stop working when the account is deactivated or deleted. Revoking on logout or password change still needs a token-version column (migration). | auth |
| L13 | ffmpeg runs on downloaded media; HLS playlists could reference local files (needs verification) | `media_processor.py` |
| L14 | **Fixed:** moved to `AppModule`. Was: `ThrottlerGuard` is registered as `APP_GUARD` inside `InterviewModule` but applies app-wide; move it to `AppModule` for clarity | `interview.module.ts` |

## Scanners

| Tool | Result |
|---|---|
| `npm audit --omit=dev` (backend) | baseline 12, after 4 high |
| `npm audit --omit=dev` (frontend) | 3 (1 critical, 2 high), not changed |
| Gitleaks | **Not run:** not installed; installing a tool was not approved |
| Semgrep | **Not run:** not installed |
| Trivy | **Not run:** not installed |
| OWASP ZAP | **Not run:** no authorized local/staging target |
| pip-audit (AI) | **Not run:** not installed in the venv |

Secrets check (manual): `.env` files exist locally in all three repos and are git-ignored. No secret values were read into this report. A full history scan for leaked secrets was not done (Gitleaks not run).
