# Borex Solaris — Pre-Phase 3 Product Improvements Report

## Summary

Implemented the requested pre-Phase 3 product improvements without changing the existing dashboard layout or Phase 1 calculation formulas. The dashboard remains the existing liquid-glass workspace; the bottom navigation now includes dedicated Notes and Settings destinations.

## Features implemented

### Settings

- Replaced the Profile navigation item with Settings.
- Moved account/profile information into Settings.
- Added functional sections for:
  - Account & Profile
  - Appearance
  - Preferences
  - Notifications
  - Subscription & Billing
  - Security & Privacy
  - Data & Storage
  - Help & About
- Profile name editing remains connected to the existing authenticated profile API.
- Reduce motion is persisted on the device.
- Device timezone is shown and used by the greeting/date logic.
- Local project/appliance cache can be cleared.
- Existing subscription/trial/cancellation behavior remains available.
- Notification controls are not shown because no notification backend is configured.

### Dynamic dashboard greeting

- Uses the device local hour to display Good morning, Good afternoon, Good evening, or Good night.
- Uses the authenticated user's first name.
- Updates every minute.
- Uses the device timezone by default.

### Saved project editing

- Saved projects can be opened and their latest calculation inputs restored.
- Existing appliances can be viewed, added, removed, renamed through their current fields, and edited.
- Wattage, quantity, operating hours, day/night usage, surge factor, and criticality remain editable.
- Project results recalculate from the existing Phase 1 calculation engine.
- Project names can be renamed and saved.
- Projects can be duplicated.
- Project save state shows Saving, Unsaved changes, Saved, or Save failed.
- Unsaved changes trigger a browser unload warning and a navigation confirmation.
- Project rows show last-modified timestamps.
- Project updates use the existing `expectedVersion` optimistic concurrency control.
- A version conflict is surfaced to the user and is never silently overwritten.

### Appliance search and catalogue

- Added a prominent catalogue search bar.
- Supports name, category, alias, and model search fields.
- Added category filters for the requested initial categories.
- Catalogue definitions remain in the existing structured `src/config/catalogues.ts` data.
- Existing legacy wattages remain explicitly labeled as suggested/provisional.
- Manual appliance entry remains available.
- Starting surge is editable.
- Power factor remains unavailable because the existing catalogue has no reliable power-factor data.

### Notes

- Added a dedicated Notes navigation destination.
- Notes support create, edit, delete, rename, search, creation date, modification date, and automatic save.
- Autosave uses a 700 ms debounce.
- Save states show Saving, Saved, and Save failed.
- Unsaved content is protected by a browser unload warning.
- Notes are persisted in PostgreSQL through Prisma.
- Every note operation is scoped to the authenticated user.
- Note updates use optimistic `version` concurrency control.
- Notes are available across devices for the same account.

### Authentication

- Added an accessible show/hide password control inside the password field.
- Passwords remain masked by default.
- Added a Forgot password link.
- Added Continue with email as the primary email login option.
- Added secure forgot-password and reset-password API flows.
- Reset tokens are generated with 256 bits of random data, hashed with SHA-256 before storage, expire after 30 minutes, and are single-use.
- Successful password resets revoke all existing refresh sessions for the user.
- Forgot-password requests are rate limited.
- Forgot-password responses do not reveal whether an account exists.
- Email delivery failure is logged; the generic recovery response remains enumeration-safe.
- If email delivery is not configured, the forgot-password endpoint returns a service-unavailable response rather than claiming mail was sent.

## Files created

- `src/greeting.ts`
- `src/greeting.test.ts`
- `src/notes/NotesView.tsx`
- `backend/src/persistence/dtos/note.dto.ts`
- `backend/src/persistence/note.controller.ts`
- `backend/src/persistence/note.module.ts`
- `backend/src/persistence/note.service.ts`
- `backend/src/persistence/note.service.spec.ts`
- `backend/src/auth/dtos/password-reset.dto.ts`
- `backend/src/auth/email.service.ts`
- `backend/src/auth/password-reset.spec.ts`
- `backend/prisma/migrations/20261227130000_notes_and_password_reset/migration.sql`
- `docs/PRE_PHASE_3_PRODUCT_IMPROVEMENTS_REPORT.md`

## Files modified

- `src/App.tsx`
- `src/styles.css`
- `src/api/client.ts`
- `src/api/client.test.ts`
- `src/auth/AuthView.tsx`
- `src/config/catalogues.ts`
- `src/config/types.ts`
- `src/persistence/sync.ts`
- `src/persistence/sync.test.ts`
- `src/persistence/types.ts`
- `backend/prisma/schema.prisma`
- `backend/src/app.module.ts`
- `backend/src/auth/auth.controller.ts`
- `backend/src/auth/auth.module.ts`
- `backend/src/auth/auth.service.ts`
- `backend/src/auth/session.service.ts`
- `backend/src/config/environment.ts`
- `.env.example`

## Database migration

`backend/prisma/migrations/20261227130000_notes_and_password_reset/migration.sql`

Adds:

- `Note` table with user ownership, local ID, title, content, version, and timestamps.
- `PasswordResetToken` table with user ownership, hashed token, expiry, used timestamp, and creation timestamp.
- Required unique indexes and cascading foreign keys.

Apply with:

```bash
npm run backend:migrate:deploy
```

## API endpoints

### Notes

- `POST /api/v1/notes` — create a note.
- `GET /api/v1/notes` — list the authenticated user's notes.
- `PATCH /api/v1/notes/:id` — update a note with `expectedVersion`.
- `DELETE /api/v1/notes/:id` — delete a note owned by the authenticated user.

### Password recovery

- `POST /api/v1/auth/forgot-password` — accept an email and send a reset link when the account exists.
- `POST /api/v1/auth/reset-password` — consume a single-use token and change the password.

Existing authentication, project, appliance, calculation, and subscription endpoints remain unchanged.

## Email provider configuration

Transactional authentication email uses the official Resend Node.js SDK. Configure:

- `RESEND_API_KEY` — Resend API key.
- `EMAIL_FROM` — verified sender, for example `Borex Solaris <noreply@example.com>`.
- `PASSWORD_RESET_URL` — frontend auth landing URL, for example `https://app.example.com`.

The API validates all three values at startup. Production requires an HTTPS landing URL. Verification and password-reset links carry their tokens in URL fragments, which are not sent to the frontend host; the frontend removes them from browser history before use. Email sends use idempotency keys and bounded retries. Delivery failures are logged without recipient addresses, tokens, or provider response bodies and do not expose account existence through the authentication endpoints.

## Tests and actual results

Final validation run:

- `npm test`: 48 passed, 15 skipped.
- `npm run backend:test`: 10 passed, 15 skipped.
- `npm run build`: passed.
- `npm run backend:build`: passed.
- `npm run backend:typecheck`: passed.

The 15 skipped tests are the existing PostgreSQL integration suites. They are skipped because `DATABASE_URL` was not configured in the test environment. Focused unit tests cover:

- Local-time greeting boundaries.
- Forgot-password/reset-password API request shape.
- Reset-token hash-only storage.
- Reset-token consumption, password update, and session revocation.
- Note owner scoping.
- Note stale-version conflict handling.
- Existing authentication, persistence, concurrency, configuration, and calculation regression tests.

## Known limitations

- PostgreSQL integration suites could not run without `DATABASE_URL`.
- Live Resend delivery could not be tested because provider credentials were not configured.
- Browser UI automation was not available in this environment.
- The existing catalogue has no reliable power-factor values, so no power-factor field is presented.
- Existing project appliance snapshots are restored from the latest calculation snapshot. A project with no calculation snapshot has no restored appliance list.

## Outstanding issues

- Configure `RESEND_API_KEY`, `EMAIL_FROM`, and `PASSWORD_RESET_URL` in the deployment environment before enabling live transactional authentication email.
- Run PostgreSQL integration tests against a dedicated test database before production release.
- Perform a browser-level pass for password visibility, note autosave, project editing, and responsive navigation.
- Add verified appliance power-factor and model data only when manufacturer-approved specifications are available.
