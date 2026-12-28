# Borex Solaris — Phase 5 Completion Report

Date: 2026-12-27

## 1. Final status

**INCOMPLETE**

The authentication incident was repaired and validated, and the repository's
core backend/frontend builds pass. However, the full Phase 5 acceptance
criteria were not met: the complete browser journey matrix, production backup
restore test, Android/Capacitor build, and full external security/production
validation remain outstanding.

## 2. Repository audit

- Frontend: React + TypeScript + Vite
- Backend: NestJS + Prisma + PostgreSQL
- Authentication: Argon2id, JWT access tokens, hashed refresh sessions, CSRF
  protection, secure refresh cookie
- Persistence: user-owned projects, appliances, calculations and notes
- Engineering: catalogue/versioning and Phase 4 eligibility restrictions
- Database: 11 migrations, schema current
- Android: no Capacitor configuration and no `android/` project in this
  repository

## 3. Authentication root cause

The historical cause cannot be proved from the current database because the
affected email address was not provided and the current database contains no
duplicate records.

What was proven:

- The current database has both `User_email_key` and
  `User_normalizedEmail_key`.
- The canonical migration was applied successfully.
- Current database inspection found zero duplicate normalized emails, zero
  case-only variants and zero whitespace variants.
- Registration and login both normalize email with `trim().toLowerCase()`.
- Registration and login both query `normalizedEmail`.
- Password hashing and verification use the same Argon2id configuration.

The current code also contained a separate defect: registration created the
user and session in separate operations. A session failure could leave an
orphaned user record and produce a later duplicate-registration response.
That defect was repaired with an atomic transaction, but it does not by itself
explain four successful registrations. The reported repeated-registration
state cannot be reproduced on the current database.

The historical deployment state remains externally blocked. No production
database or affected email was available for comparison.

## 4. Duplicate email investigation

Safe database inspection found:

- 3 current user records
- 0 duplicate normalized email values
- 0 duplicate canonical email values
- 0 whitespace variants
- 0 case-only variants
- 0 existing records changed

One current account has 7 projects and 1 subscription. The account was not
deleted, merged or reset. Password hashes, refresh tokens, reset tokens and
other credentials were not queried or printed.

The canonical migration:

- adds `normalizedEmail`
- normalizes with `LOWER(BTRIM(email))`
- rejects deployment if duplicates exist
- makes the column non-null
- creates a unique index

Because the current database has no duplicates, no account merge or deletion
was performed.

## 5. Database reconciliation performed

- No duplicate normalized email records found.
- No account ownership data was merged or deleted.
- No destructive database operation was performed.
- `prisma migrate status` reported: database schema is up to date.
- 11 migrations were found.

## 6. Authentication fixes

- Registration now creates the user and refresh session in one Prisma
  transaction.
- A session creation failure rolls back the user insert.
- Password reset token consumption, password update and session revocation now
  occur in one transaction.
- Existing canonical email normalization and database uniqueness are preserved.
- Registration and login use the same normalized email implementation.
- Argon2id password verification remains compatible with existing accounts.
- A regression test verifies registration rollback after session creation
  failure.
- The browser flow verifies registration, logout, login, incorrect-password
  rejection, duplicate registration, forgot-password UI, reset-password UI,
  old-password rejection and new-password login.

## 7. Security findings and severity

### Fixed

- **High:** partial registration write after session failure. Fixed with an
  atomic transaction.
- **High:** case/whitespace email duplicate bypass. Database canonical unique
  constraint already present; validated by integration tests.

### Remaining

- **Medium:** request timeout limits are not explicitly configured.
- **Medium:** no request correlation identifier is currently emitted.
- **Medium:** no service metrics endpoint is implemented.
- **Medium:** production backup/restoration was documented only as a procedure;
  a separate test database restore was not performed.
- **Low:** frontend bundle is 519.60 kB minified and triggers Vite's
  >500 kB warning.

No unresolved critical security defect was identified in the reviewed
authentication, ownership, authorization or engineering-eligibility paths.

## 8. Database reliability findings

- Prisma schema and migration status are consistent.
- Current database has no duplicate normalized emails.
- User-owned persistence paths include `userId` constraints.
- Foreign keys and unique indexes are present.
- Migration `20261227180000_authentication_email_canonical` safely fails
  instead of silently merging conflicting accounts.
- A backup and restore procedure was not executed against a separate test
  database.

## 9. API changes

No public API contract was changed.

Internal changes:

- Registration user/session creation is atomic.
- Password reset token/password/session changes are atomic.
- Frontend test selection was separated from backend integration tests.
- Playwright selectors were made unambiguous.

## 10. End-to-end test results

Playwright ran two projects:

- Desktop Chrome: passed
- Android-phone emulation (`Pixel 7`): passed

The tested journey covered registration, logout, login, incorrect password,
duplicate registration with capitalization/whitespace, forgot-password UI,
password reset, old-password rejection and new-password login.

The forgot-password request was mocked in the browser test to isolate the UI
from external email delivery. The reset token was inserted directly in the
test database, and the real reset-password API was exercised.

The complete Phase 5 journey matrix was not implemented. Projects, notes,
settings, subscription entitlement, advanced engineering, unavailable solar
resource, and provisional component warning journeys remain untested in
browser-level automation.

## 11. Engineering regression results

Backend engineering tests passed, including catalogue and eligibility coverage.
The repository continues to preserve:

- Phase 1 methodology v1.0.0
- provisional component restrictions
- unavailable-state behavior
- catalogue snapshot preservation

No production engineering recommendation was enabled.

## 12. Performance measurements

- Frontend production build: 42.45 seconds
- Frontend bundle: 519.60 kB JavaScript, 24.95 kB CSS
- Vite emitted a >500 kB chunk warning.
- No API latency or database query baseline was captured.
- No optimization was applied without supporting evidence.

## 13. Mobile validation

The Playwright Pixel 7 emulation passed the authentication journey.
This is browser emulation, not a live Android device test.

No responsive test suite exists for project, notes, settings, advanced sizing,
modal behavior, keyboard interactions or safe-area handling.

## 14. Android build and device test results

Android validation is blocked:

- no `capacitor.config.ts` in this repository
- no `android/` project
- no Android build script
- `adb` exists, but no project or emulator was available for a build/device
  test

No production-signed release was created.

## 15. Observability changes

Existing observability:

- structured Nest logger messages
- request method/path/status/duration logging
- global exception filter with safe client responses
- health/readiness endpoints
- provider failure handling

Remaining:

- request correlation IDs
- basic service metrics
- explicit external-provider health separation in the health contract

## 16. Files created and modified

- `backend/src/auth/auth.service.ts`
- `backend/src/auth/session.service.ts`
- `backend/src/auth/auth.integration.spec.ts`
- `backend/src/auth/password-reset.spec.ts`
- `playwright.config.ts`
- `e2e/auth.spec.ts`
- `vitest.config.ts`
- `docs/PHASE_5_COMPLETION_REPORT.md`

No migration was added because the canonical-email migration already exists.

## 17. Migrations

Existing migration:

- `backend/prisma/migrations/20261227180000_authentication_email_canonical`

No new migration was required.

## 18. Actual test counts

- Backend: 13 files, 41 tests passed
- Frontend: 5 files, 23 tests passed
- Playwright: 2 projects, 2 tests passed
- Authentication integration: 9 tests passed

## 19. Build results

- Frontend production build: passed
- Backend production build: passed
- Backend TypeScript check: passed
- Prisma migration status: up to date
- Prisma client generation: passed

## 20. Remaining blockers

1. Complete the full browser journey matrix.
2. Add a separate test database backup/restore validation.
3. Add explicit API request timeout and correlation identifiers.
4. Add service metrics and provider-health separation.
5. Add Capacitor/Android project configuration and build a debug APK.
6. Perform live device/emulator testing.
7. Run a production environment security review with real deployment secrets.
8. Provide the affected email and production database access if historical
   duplicate-account recovery is required.

## 21. Production-readiness decision

**NOT PRODUCTION READY**

The authentication incident is repaired and the core builds/tests pass, but
Phase 5 acceptance criteria remain incomplete. The repository should not be
declared production ready until the remaining browser journeys, backup
restore, Android validation, and external production checks are completed.
