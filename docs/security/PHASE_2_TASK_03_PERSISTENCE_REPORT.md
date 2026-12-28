# Borex Solaris - Phase 2 Task 03 Persistence Report

**Date:** 2026-12-26  
**Task:** User Data, Persistence and Frontend Integration  
**Status:** Task 03 implemented; engineering review required before Task 04

## 1. Scope and documentation reviewed

Before implementation, the following documents and implementation surfaces were inspected:

- `docs/PHASE_1_FINAL_CLOSURE_REPORT.md`
- `docs/PHASE_2_TASK_01_BACKEND_FOUNDATION_REPORT.md`
- `docs/PHASE_2_TASK_02_AUTHENTICATION_REPORT.md`
- `backend/prisma/schema.prisma`
- `backend/src/app.module.ts`
- `backend/src/main.ts`
- `backend/src/auth/*`
- `src/App.tsx`
- `src/main.tsx`
- `src/engine/*`
- Existing `localStorage` keys and data shapes

The Phase 1 calculation engine remained unchanged. Its source was moved to a neutral shared location without formula or output changes.

## 2. Architecture decision: calculation engine reuse

The existing Phase 1 engine was a clean, independent TypeScript module. It was moved from `src/engine/` to `shared/engine/`.

The frontend imports:

```text
../shared/engine
```

The backend imports:

```text
../../../shared/engine/index.js
```

This allows both applications to use the same functions:

- `calculateLoadSummary`
- `calculateHighestSingleApplianceSurge`
- `METHODOLOGY_VERSION`
- Existing validation functions

No calculation formula was rewritten. The engine tests moved with the engine and continue to verify the Phase 1 methodology.

The backend calculation endpoint recomputes load results from validated inputs. A client-supplied `result` property is rejected by the DTO whitelist. The backend never accepts client results as independently verified recommendations.

Stored snapshots are explicitly marked:

```json
{
  "snapshotType": "stored-calculation",
  "methodologyVersion": "1.0.0",
  "computedAt": "ISO-8601 timestamp"
}
```

## 3. Database architecture

The Prisma schema now includes:

### User

Existing authentication user model, extended with relationships to:

- Appliance configurations
- Saved projects
- Calculation snapshots

### ApplianceConfiguration

Fields:

- `id`
- `userId`
- `localId`
- `name`
- `category`
- `watts`
- `qty`
- `hours`
- `daytimeHours`
- `nighttimeHours`
- `period`
- `critical`
- `surge`
- `createdAt`
- `updatedAt`

Constraints:

- Unique `[userId, localId]`
- User foreign key with cascade delete
- Index on `[userId, updatedAt]`
- Database checks for positive wattage and quantity
- Database checks for valid usage durations
- Database check that `hours` equals day plus night hours
- Database check that surge is at least 1

### SavedProject

Fields:

- `id`
- `userId`
- `localId`
- `name`
- `connected`
- `daily`
- `createdAt`
- `updatedAt`

Constraints:

- Unique `[userId, localId]`
- User foreign key with cascade delete
- Index on `[userId, updatedAt]`
- Non-negative connected-load and daily-energy checks

### CalculationSnapshot

Fields:

- `id`
- `userId`
- `projectId`
- `localId`
- `name`
- `inputs`
- `result`
- `methodologyVersion`
- `createdAt`
- `updatedAt`

Constraints:

- Unique `[userId, localId]`
- User foreign key with cascade delete
- Optional project foreign key with `ON DELETE SET NULL`
- Indexes on user creation time and project ID

The optional `localId` allows server-created history without a local synchronization ID, while the unique composite prevents duplicate synchronized snapshots.

## 4. Prisma migrations

Migrations applied to the real local PostgreSQL database:

1. `20261226100000_init`
2. `20261226120000_authentication`
3. `20261226150000_persistence`
4. `20261226160000_persistence_constraints`

Final migration status:

```text
4 migrations found
Database schema is up to date!
```

The local database connection is:

```text
postgresql://borex@127.0.0.1:55432/borex_solaris
```

This is a real disposable PostgreSQL 16 development database initialized in session storage. It is not a production database.

## 5. Backend API

All persistence endpoints require the access-token guard. Ownership is enforced in every service query by using the authenticated user ID from the JWT.

### Appliance configurations

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/v1/appliances` | POST | Idempotently upsert by `[userId, localId]` |
| `/api/v1/appliances` | GET | List authenticated user's configurations |
| `/api/v1/appliances/:id` | GET | Retrieve owned configuration |
| `/api/v1/appliances/:id` | PATCH | Update owned configuration |
| `/api/v1/appliances/:id` | DELETE | Delete owned configuration |

### Saved projects

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/v1/projects` | POST | Idempotently upsert by `[userId, localId]` |
| `/api/v1/projects` | GET | List authenticated user's projects |
| `/api/v1/projects/:id` | GET | Retrieve owned project |
| `/api/v1/projects/:id` | PATCH | Update owned project |
| `/api/v1/projects/:id` | DELETE | Delete owned project |

Deleting a project preserves calculation snapshots by setting `projectId` to null.

### Calculation history

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/v1/calculations` | POST | Validate inputs, recompute with the shared engine, and store snapshot |
| `/api/v1/calculations` | GET | List authenticated user's snapshots |
| `/api/v1/calculations/:id` | GET | Retrieve owned snapshot |

Calculation creation:

- Accepts `inputs.appliances`.
- Rejects client-supplied `result`.
- Uses the shared Phase 1 engine.
- Stores the server-computed result.
- Stores the methodology version.
- Uses `localId` upsert semantics for retry-safe synchronization.

### Profile

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/v1/auth/me` | GET | Retrieve authenticated profile |
| `/api/v1/auth/me` | PATCH | Update authenticated display name |

## 6. DTO validation

Authentication and persistence DTOs use:

- Whitelisted properties
- Rejection of non-whitelisted properties
- Email, string, UUID, enum, number, integer, range, and length validation
- Nested calculation appliance validation
- Cross-field usage validation
- Server-side engine validation

Appliance schedule validation requires:

- At least one day/night duration
- Combined day/night duration no greater than 24 hours
- `hours` equal to day plus night hours

The calculation endpoint validates engine-specific cross-field rules, including quantity, wattage, usage, power factor, starting multiplier, and demand factor.

## 7. Frontend integration

The frontend now uses:

- `AuthProvider` for authentication state
- Memory-only access-token storage
- HttpOnly refresh cookie
- CSRF token retrieval
- Automatic session restoration
- Deduplicated refresh requests
- Login and registration screens matching the existing Borex visual system
- Logout
- Profile retrieval and update

No authentication token is stored in localStorage.

### Access-token lifecycle

The API client:

- Keeps the access token in module memory.
- Adds the access token to protected API requests.
- Requests a CSRF token before mutating requests.
- Sends cookies with `credentials: 'include'`.
- Refreshes once when simultaneous requests receive 401 responses.
- Retains only one in-flight refresh promise.
- Clears the access token after refresh failure.

### Session restoration

On application load:

1. The frontend requests `/auth/refresh`.
2. The refresh endpoint uses the HttpOnly cookie.
3. A short-lived access token and user are returned.
4. The application enters authenticated state.

If refresh fails, the frontend enters unauthenticated state.

### Existing frontend behavior

The dashboard, navigation, calculator UI, project list, and Phase 1 load calculations remain in place. The existing local calculator is used after authentication.

The frontend profile view now displays the server profile and supports display-name update and logout.

## 8. Local-to-server synchronization

Existing browser-local structures are:

```text
borex-solaris-loads
borex-solaris-projects
```

The existing load shape was normalized by the previous Phase 1 code. The synchronization layer preserves that shape and adds an optional `serverId`.

On authenticated session restoration:

1. Server appliances, projects, and calculation history are fetched.
2. Each local appliance is upserted by its stable local UUID.
3. Each local project is upserted by its stable local UUID.
4. Server-only records are merged into the frontend state.
5. Local storage is updated only after server operations succeed.

Duplicate prevention:

- Server appliance and project tables have unique `[userId, localId]`.
- POST endpoints use Prisma upsert.
- Calculation snapshots use local-ID upsert for retry-safe creation.
- Frontend merge functions de-duplicate by `localId`.

Network failure behavior:

- Local state remains available.
- Local storage is not deleted.
- The UI displays a server-sync warning.
- Server persistence is retried during the next authenticated synchronization.

The existing local project summary is migrated as a saved project. Existing local projects do not contain full appliance inputs, so they cannot be reconstructed into calculation-history snapshots without inventing inputs.

## 9. Frontend persistence behavior

Appliance edits:

- Update local state and localStorage immediately.
- Upsert the appliance configuration to the server.
- Delete server rows for removed local appliances when a server ID is known.
- Preserve local data on server failure.

Project save:

- Saves the project locally immediately.
- Creates or updates the server project.
- Creates a server-computed calculation snapshot using current appliance inputs.
- Updates the server project ID in frontend state.
- Keeps the local project on server failure.

The Projects view shows server-saved calculation-history count in the profile section.

## 10. Security and ownership

The backend enforces ownership using JWT user ID:

- Every persistence query contains `userId`.
- Cross-user retrieve/update/delete returns `404`.
- Responses omit `userId`.
- No frontend user ID is trusted for ownership.
- The frontend uses only the authenticated access token.

The existing authentication security remains in place:

- Argon2id password hashing
- HttpOnly refresh cookie
- Short-lived access token
- Refresh-token rotation and reuse detection
- CSRF protection
- Registration/login/refresh rate limiting
- Generic login and duplicate-registration responses

## 11. Tests

### Backend

Database-backed test suite:

- Test files: 6 passed
- Tests: 16 passed

Coverage includes:

- User A cannot access User B appliances
- Appliance create/list/update/delete
- Appliance duplicate local-ID upsert
- Project create/list/update/delete
- Project ownership isolation
- Project duplicate local-ID upsert
- Calculation snapshot server recomputation
- Client-supplied result rejection
- Calculation history ownership isolation
- Calculation local-ID retry de-duplication
- Invalid calculation input rejection
- Authenticated profile update
- Database persistence

The test suite runs database-backed files sequentially to prevent shared-database cleanup races.

### Frontend

Frontend/shared-engine test suite:

- Test files: 7 passed, 3 skipped
- Tests: 37 passed, 10 skipped

Coverage includes:

- Existing Phase 1 engine regression tests
- Session restoration and concurrent refresh deduplication
- Simultaneous 401 refresh deduplication
- Expired-session rejection
- Local-to-server synchronization
- Stable local-ID de-duplication

The skipped tests are existing environment-dependent tests and database tests without `DATABASE_URL`.

## 12. Verification

Backend:

- `npm run backend:typecheck`: PASS
- `DATABASE_URL=... npm run backend:test`: PASS, 16 tests
- `npm run backend:build`: PASS
- `prisma migrate deploy`: PASS
- `prisma migrate status`: PASS, schema up to date
- Live `/api/v1/health`: PASS with PostgreSQL

Frontend:

- `npx tsc -b --pretty false`: PASS
- `npm test`: PASS, 37 tests
- `npm run build`: PASS

The frontend production build completed successfully.

No browser end-to-end test was performed in this task. The frontend authentication and synchronization behavior is covered by unit/API-client tests, but browser-level login and localStorage migration have not been verified in a browser.

## 13. Files created or changed

### Shared engine

- `shared/engine/*`
- `shared/package.json`
- `src/App.tsx` import changed to shared engine

### Backend persistence

- `backend/src/persistence/appliance.controller.ts`
- `backend/src/persistence/appliance.service.ts`
- `backend/src/persistence/appliance.module.ts`
- `backend/src/persistence/project.controller.ts`
- `backend/src/persistence/project.service.ts`
- `backend/src/persistence/project.module.ts`
- `backend/src/persistence/calculation.controller.ts`
- `backend/src/persistence/calculation.service.ts`
- `backend/src/persistence/calculation.module.ts`
- `backend/src/persistence/dtos/*`
- `backend/src/persistence/persistence.integration.spec.ts`
- `backend/src/auth/dtos/update-profile.dto.ts`
- `backend/src/auth/auth.controller.ts`
- `backend/src/auth/auth.service.ts`
- `backend/src/app.module.ts`

### Prisma

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20261226150000_persistence/migration.sql`
- `backend/prisma/migrations/20261226160000_persistence_constraints/migration.sql`

### Frontend

- `src/api/client.ts`
- `src/api/client.test.ts`
- `src/auth/AuthContext.tsx`
- `src/auth/AuthView.tsx`
- `src/persistence/types.ts`
- `src/persistence/sync.ts`
- `src/persistence/sync.test.ts`
- `src/App.tsx`
- `src/main.tsx`
- `src/styles.css`

## 14. Outstanding issues

1. Browser-level login, session restoration, and local-to-server migration were not verified with an automated browser test.
2. The disposable PostgreSQL database is session-local and not suitable for production.
3. Existing local projects contain only summary values, not full appliance inputs; these cannot be reconstructed into history snapshots without inventing data.
4. No native Android/Capacitor project exists, so native secure storage remains a future platform decision.
5. Project deletion is available through the backend API but has no dedicated frontend delete control.
6. Concurrent frontend edits can race; the current persistence layer uses immediate local updates and server calls, with server failure warnings.

## 15. Task completion boundary

Task 03 establishes authenticated user data, persistence, and frontend integration.

It does not implement:
Resolve the current account registration failure and verify it end-to-end.Resolve the current account registration failure and verify it end-to-end.Resolve the current account registration failure and verify it end-to-end.
- Paystack
- Subscriptions or Premium entitlements
- AI recommendations
- Task 04
- UI redesign
- Phase 1 calculation methodology changes

The implementation is ready for engineering review.
