# Borex Solaris - Phase 2 Task 02 Authentication Report

**Date:** 2026-12-26  
**Task:** Database Readiness and Authentication  
**Status:** Task 02 implemented; engineering review required before the next milestone

## 1. Scope and starting point

Task 01 was inspected first, including:

- `docs/PHASE_2_TASK_01_BACKEND_FOUNDATION_REPORT.md`
- `backend/prisma/schema.prisma`
- `backend/src/app.module.ts`
- `backend/src/main.ts`
- `backend/src/config/environment.ts`
- `backend/src/database/prisma.service.ts`
- `backend/src/health/*`
- Root `package.json`

The existing frontend platform has no Capacitor or Android project. It is a Vite/React frontend with browser-local project persistence. No authentication client or native token storage implementation exists.

The Phase 1 calculation engine and frontend source were not modified.

## 2. PostgreSQL readiness

The system PostgreSQL cluster is available on `127.0.0.1:5432`, but the current process cannot access its administrative account:

- `pg_isready` reports the system cluster is accepting connections.
- `sudo` and `runuser` cannot elevate because the environment has the `no new privileges` restriction.
- Peer authentication rejects the `postgres` role for the current OS user.

To establish a real local development database without pretending that the inaccessible system cluster was used, a dedicated PostgreSQL 16 cluster was initialized in session storage:

- Port: `55432`
- Database: `borex_solaris`
- Role: `borex`
- Authentication: local trust authentication for this disposable development cluster
- Connection: `postgresql://borex@127.0.0.1:55432/borex_solaris`

The database was queried successfully:

```text
borex|borex_solaris
```

This is a real PostgreSQL database connection, not placeholder credentials.

## 3. Prisma migrations

The following migrations were applied to the local database:

1. `20261226100000_init`
   - Creates `BackendHealth`.
2. `20261226120000_authentication`
   - Creates `User`.
   - Creates `AuthSession`.
   - Creates unique and lookup indexes.
   - Adds the user/session foreign key with cascade delete.

The authentication migration was initially applied with a SQL typo and failed. It was marked rolled back through Prisma, corrected, and reapplied.

Final migration status:

```text
2 migrations found
Database schema is up to date!
```

Verified PostgreSQL tables:

```text
AuthSession
BackendHealth
User
_prisma_migrations
```

The initial migration and authentication migration are both persisted in `backend/prisma/migrations/`.

## 4. Database models

### User

Fields:

- `id`: UUID primary key
- `email`: unique, normalized by the backend
- `name`
- `passwordHash`
- `createdAt`
- `updatedAt`

Indexes:

- Unique email index
- Created-time index

### AuthSession

Fields:

- `id`: UUID primary key
- `userId`: foreign key to `User`
- `familyId`: refresh-token rotation family
- `refreshTokenHash`: unique SHA-256 hash of the opaque refresh token
- `expiresAt`
- `revokedAt`
- `replacedAt`
- `createdAt`
- `updatedAt`

Indexes:

- Unique refresh-token hash
- User ID
- Family ID
- Expiration time

The relationship uses `ON DELETE CASCADE`.

## 5. Authentication API

Endpoints:

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/v1/auth/csrf-token` | GET | Creates a double-submit CSRF token and cookie |
| `/api/v1/auth/register` | POST | Creates a user and session |
| `/api/v1/auth/login` | POST | Authenticates a user and creates a session |
| `/api/v1/auth/refresh` | POST | Rotates an active refresh token |
| `/api/v1/auth/logout` | POST | Revokes the presented refresh session |
| `/api/v1/auth/me` | GET | Returns the authenticated user profile |

Registration and login responses contain:

- Short-lived access token
- User identity fields

They do not contain password hashes or refresh-token hashes.

The refresh token is sent only as an HttpOnly cookie. The access token is returned to the caller so a web client can keep it in memory. No browser authentication-token localStorage integration was added.

## 6. Security decisions

### Password storage

- Passwords are hashed using Argon2id.
- Argon2 parameters:
  - Memory cost: 65,536 KiB
  - Time cost: 3
  - Parallelism: 4
- Plaintext passwords are never stored.
- Password hashes are never returned through API responses.

### Access tokens

- Signed using `JWT_ACCESS_SECRET`.
- Default lifetime: 900 seconds.
- Issuer: `borex-solaris`
- Audience: `borex-solaris-api`
- Verified by the access-token guard on `/auth/me`.

### Refresh tokens

- Opaque random 384-bit tokens are generated with `crypto.randomBytes`.
- Only a SHA-256 hash is stored in PostgreSQL.
- The refresh token is stored in an HttpOnly cookie.
- Cookie path is `/api/v1/auth`.
- Secure, SameSite, and optional Domain settings come from environment configuration.
- Default development cookie mode is insecure only because local HTTP development requires it; production requires explicit secure configuration.

### Rotation and reuse detection

When refresh is requested:

1. The token hash is looked up.
2. A revoked session is rejected.
3. A previously rotated session is recognized as reuse and revokes every active session in the same family.
4. An active session is atomically marked revoked/replaced.
5. A new session is created with the same family ID.

The database update uses a conditional `updateMany` to prevent concurrent refresh requests from both succeeding.

### Logout

Logout revokes the presented refresh session and clears the refresh cookie.

Invalid logout cookies do not expose a distinction; logout returns success.

### Enumeration resistance

- Missing users and incorrect passwords produce the same login response:
  `Invalid email or password`.
- A dummy Argon2 verification is performed for unknown emails to reduce timing differences.
- Duplicate registration returns a generic conflict:
  `Registration could not be completed`.

### Request validation

Authentication DTOs use:

- Email normalization
- Email format validation
- Name length validation
- Password length validation
- Whitelisted properties
- Rejection of non-whitelisted properties

### Rate limiting

The registration, login, and refresh routes use NestJS throttling:

- Registration: 5 requests/minute
- Login: 5 requests/minute
- Refresh: 10 requests/minute

### CSRF protection

The backend uses `csrf-csrf` double-submit protection:

- A GET `/auth/csrf-token` endpoint supplies a token.
- The CSRF cookie is HttpOnly.
- Mutating authentication requests require the matching `x-csrf-token` header.
- Cookie security and SameSite settings are environment-controlled.
- Production should use HTTPS and a secure cookie.

### Native Android storage

No native Android/Capacitor project exists in this repository. Therefore, no native token-storage assumption was introduced. Native Android secure storage remains a future platform decision and must be implemented only when the native application is present.

## 7. Environment variables

The root `.env.example` now documents:

- `JWT_ACCESS_SECRET`
- `ACCESS_TOKEN_TTL_SECONDS`
- `REFRESH_TOKEN_TTL_SECONDS`
- `COOKIE_SECURE`
- `COOKIE_SAME_SITE`
- `COOKIE_DOMAIN`
- `CSRF_SECRET`

Environment validation requires:

- An access secret of at least 32 characters
- A CSRF secret of at least 32 characters
- TTL values from 60 to 2,592,000 seconds
- Boolean cookie security
- `strict`, `lax`, or `none` SameSite
- Secure cookies when SameSite is `none`

No real secret is committed.

## 8. Tests

Backend test result with the real local PostgreSQL database:

- Test files: 5 passed
- Tests: 12 passed

Coverage includes:

- Successful registration
- Duplicate email rejection
- Password hash persistence
- Successful login
- Incorrect password rejection
- Protected profile access
- Expired access-token rejection
- Refresh-token rotation
- Reuse of a revoked refresh token
- Family revocation after reuse
- Logout and session revocation
- Database persistence of users and sessions

The database-backed integration test uses `DATABASE_URL` and is skipped when no database URL is provided.

## 9. Dependency audit

The original Task 01 audit found four high-severity advisories:

| Affected dependency | Vulnerability | Safe update |
|---|---|---|
| `@nestjs/config` | Lodash code injection/prototype-pollution advisories | `4.0.2` → `4.0.4` |
| `lodash` | Advisories through `@nestjs/config` | `4.17.23` → `4.18.1` |
| `@nestjs/platform-express` | Multer pending-fileFilter denial-of-service advisory | `11.2.7` → `11.2.15` |
| `multer` | Pending-fileFilter denial-of-service advisory | `2.4.0` → `2.5.0` |

The updates were made as non-forced, semver-compatible dependency updates. No forced upgrade or vulnerability suppression was used.

`npm install --package-lock-only` completed with:

```text
found 0 vulnerabilities
```

`npm ls` confirms:

- `@nestjs/config@4.0.4`
- `lodash@4.18.1`
- `@nestjs/platform-express@11.2.15`
- `multer@2.5.0`

The npm audit HTTP endpoint returned an endpoint error during the final direct audit command. The package-lock-only audit and dependency tree both reported the vulnerabilities resolved.

## 10. Verification

Backend:

- `npm run backend:typecheck`: PASS
- `DATABASE_URL=... npm run backend:test`: PASS, 12 tests
- `npm run backend:build`: PASS
- `prisma migrate deploy`: PASS
- `prisma migrate status`: PASS, schema up to date
- Live `/api/v1/health`: PASS with real PostgreSQL database

Frontend:

- `npm test`: PASS, 32 tests passed and 6 skipped
- `npm run build`: PASS

The frontend test runner also discovers backend test files; the database-backed integration test is skipped unless `DATABASE_URL` is supplied.

## 11. Outstanding issues

1. The disposable PostgreSQL cluster is session-local and will not be a production database.
2. The system PostgreSQL cluster could not be administered because privilege escalation is blocked.
3. Production database credentials and HTTPS deployment settings remain outside this task.
4. No frontend authentication client was added because this task is backend-only and the existing frontend has no authentication platform integration.
5. No native Android secure-token implementation was added because no Capacitor or Android project exists.
6. The npm audit HTTP endpoint failed, although package-lock-only audit reported zero vulnerabilities and the dependency tree confirms patched versions.

## 12. Task completion boundary

Task 02 completes database readiness and backend authentication foundation.

It does not implement:

- Paystack
- Subscriptions
- AI recommendations
- UI redesign
- Phase 1 calculation changes
- The next milestone

The implementation is ready for engineering review.
