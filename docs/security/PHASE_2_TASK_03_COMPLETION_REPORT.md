# Phase 2 Task 03 Completion Report

**Date:** 2026-12-26  
**Status:** Complete

## What was implemented

- Added optimistic concurrency control to saved projects using a database version number.
- Project updates now require `expectedVersion`; stale updates return HTTP 409 Conflict.
- Concurrent updates from two authenticated sessions are tested: one succeeds and the other receives 409.
- Added an existing-project merge path for local migration. A missing expected version returns the server record without overwriting it.
- Added user-scoped browser storage for appliances and projects.
- Added one-time migration of legacy global localStorage records to the first authenticated user.
- Removed legacy global keys after migration to prevent subsequent users from receiving the prior user's local data.
- Added a project deletion control to the existing project rows.
- Deletion requires browser confirmation.
- Frontend deletion calls the ownership-protected backend endpoint and removes the project from UI and localStorage only after server success.
- Backend deletion remains ownership-enforced with `DELETE /api/v1/projects/:id`.

## Files created or modified

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20261226170000_project_concurrency/migration.sql`
- `backend/src/persistence/dtos/project.dto.ts`
- `backend/src/persistence/project.service.ts`
- `backend/src/persistence/persistence.integration.spec.ts`
- `src/persistence/types.ts`
- `src/persistence/sync.ts`
- `src/persistence/sync.test.ts`
- `src/App.tsx`
- `src/styles.css`

## Database changes and migrations

- Added `SavedProject.version INTEGER NOT NULL DEFAULT 1`.
- Migration: `20261226170000_project_concurrency`.
- Existing project rows receive version 1.
- No existing user data was deleted or reset.

## Tests executed and actual results

### Backend persistence integration

- `DATABASE_URL=postgresql://borex@127.0.0.1:55432/borex_solaris npx vitest run --config backend/vitest.config.mts backend/src/persistence/persistence.integration.spec.ts`
  - 1 test file passed
  - 4 tests passed
- Coverage includes:
  - Appliance ownership and CRUD
  - Project ownership and CRUD
  - Concurrent updates from two sessions
  - HTTP 409 stale update rejection
  - Unauthorized project deletion
  - Authorized project deletion

### Frontend synchronization

- `npm test -- src/persistence/sync.test.ts`
  - 1 test file passed
  - 3 tests passed
- Covers stable local-ID merging and server-backed deletion.

### Real-browser persistence

- Registered a real account with legacy global localStorage project/appliance data.
- The project migrated to user-scoped storage and synchronized to the server.
- Project count was 1 before refresh.
- Browser refresh restored the project and count remained 1.
- Delete confirmation was accepted.
- Project disappeared from UI.
- Browser refresh confirmed the project remained deleted.

## Evidence supporting completion

- Browser network showed project/appliance POST and GET requests to the real backend.
- The browser storage key became `borex-solaris-projects:<authenticated-user-id>`.
- The database-backed integration test verified the version increment and 409 conflict.
- The browser refresh and deletion checks used the real frontend and real PostgreSQL database.

## Known limitations

- Legacy global localStorage can only be migrated to the first authenticated user. This is intentional to prevent leaking pre-auth data to later accounts.
- The UI currently supports project creation and deletion; project field editing is not a separate UI feature.
- The disposable PostgreSQL database is session-local.

## Outstanding issues

- None for Task 03 within the requested scope.
