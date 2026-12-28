# Borex Solaris - Production Readiness Audit

**Audit date:** 2026-12-28

## Final verdict

**NOT PRODUCTION READY**

The application has a substantial working software foundation, but production readiness requires external infrastructure, approved engineering data, staging verification, restore evidence, and physical Android installation testing.

## What has been completed

- React 19, Vite, NestJS, Prisma, PostgreSQL, and Capacitor architecture.
- Project-local monorepo Git root and separate web, API, mobile, and shared areas.
- Official GitHub remote configured and `main` pushed.
- npm CI workflow for typecheck, tests, builds, and Prisma validation.
- Phase 1 methodology `1.0.0` preserved.
- Frontend and backend typechecks pass.
- Frontend build passes.
- Backend build passes.
- Frontend unit tests: 55 passed.
- Backend unit/integration tests: 44 passed in the isolated baseline, with the authentication integration suite passing separately: 9 passed.
- Prisma schema validates.
- Eleven migrations are applied to the local database.
- Liveness and readiness endpoints pass against the local API.
- Authentication implementation includes Argon2id, refresh sessions, password reset, CSRF, CORS, Helmet, throttling, and normalized email uniqueness.
- Project, appliance, calculation, note, subscription, and ownership persistence exist.
- Advanced engineering is authoritative in the backend and uses eligibility states.
- Catalogue and PVGIS/provider safety infrastructure exist.
- Backend and provider health endpoints exist.
- npm production dependency audit found zero vulnerabilities.
- Android debug APK build succeeds.
- The APK is at `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`.
- The debug APK was installed and launched successfully on the connected TECNO device.

## What is missing or not verified

### External engineering blockers

- Exact approved manufacturer specifications for the candidate components.
- Final surge-duration and temperature-derating verification.
- Approved battery, inverter, panel, and controller compatibility data.
- Live approved solar-resource provider and fallback approval.
- Final loss-methodology approval.
- Production eligibility remains intentionally disabled.

### Infrastructure and deployment

- No Render deployment configuration or service is present.
- No staging database or staging environment is configured.
- No HTTPS production smoke test has been performed.
- No separate staging backup/restore test has passed.
- No production database migration has been performed.
- No real backup and restore evidence exists.
- The current database role cannot create a separate test database.
- Frontend and backend deployment domains are not configured.
- Cookie domain, secure cookie, SameSite, CORS, CSRF, and email provider settings require production values.

### Browser and security validation

- Full desktop/mobile Playwright matrix is not completely proven in one uninterrupted pass.
- A backend full-suite run previously timed out in an authentication setup hook under high suite load; the same authentication suite passed 9/9 when isolated.
- No independent penetration test or production security review was performed.
- Request metrics and provider health exist, but external alerting and log aggregation do not.

### Mobile

- The APK is a debug APK, not a production-signed release.
- The physical device has been installed and launched, but backend/API journeys remain untested.
- The phone must be configured with the deployed HTTPS API URL for real backend communication.
- Android app API configuration is not deployed: `VITE_API_BASE_URL` must point to HTTPS in the production APK.
- `http://127.0.0.1:3001` is invalid for a physical phone because that address is the phone itself.
- Cleartext HTTP must not be used for production mobile authentication.
- Safe-area, navigation, persistence, and real-device backend communication are untested.

## Readiness by area

| Area | Status |
|---|---|
| Repository structure | PASS |
| Frontend software build | PASS |
| Backend software build | PASS |
| Unit tests | PASS |
| Authentication integration | PASS isolated |
| Database schema/migrations | PASS local |
| Production dependency audit | PASS |
| Engineering approval | BLOCKED |
| Staging | BLOCKED |
| Production deployment | BLOCKED |
| Backup/restore | BLOCKED |
| Android APK build | PASS |
| Physical Android install/launch | PASS |
| Physical Android backend journey | BLOCKED |
| Overall production readiness | **FAIL** |

## Render backend deployment

Use the GitHub repository with Render Web Service.

Required build command:

```bash
npm ci && npm run backend:prisma:generate && npm run build:api && npm run backend:migrate:deploy
```

Required start command:

```bash
npm run backend:start
```

Required environment variables:

- `NODE_ENV=production`
- `DATABASE_URL=<Render PostgreSQL internal database URL>`
- `PORT=<Render-provided port>` or omit when the application reads Render's injected port
- `CORS_ORIGINS=<exact frontend HTTPS origin>`
- `JWT_ACCESS_SECRET=<random secret of at least 32 characters>`
- `CSRF_SECRET=<different random secret of at least 32 characters>`
- `COOKIE_SECURE=true`
- `COOKIE_SAME_SITE=none` for separate frontend/API domains, with HTTPS
- `COOKIE_DOMAIN=<only if required by the deployed domain arrangement>`
- `ACCESS_TOKEN_TTL_SECONDS=900`
- `REFRESH_TOKEN_TTL_SECONDS=604800`
- `PVGIS_BASE_URL=<approved provider contract>`
- `PVGIS_TIMEOUT_MS`
- `PVGIS_CACHE_TTL_SECONDS`
- `PVGIS_MAX_RETRIES`
- `RESEND_API_KEY`, `EMAIL_FROM`, and `PASSWORD_RESET_URL` (required by API startup for transactional authentication email)

Health check:

```text
/api/v1/health/ready
```

Create the PostgreSQL database separately or with a Render blueprint, migrate through the build/deploy command, and never run migrations against a production database without a backup.

## Frontend deployment

Deploy `apps/web` as a Render Static Site or use a separate approved web host.

Build command:

```bash
npm ci && npm run build:web
```

Publish directory:

```text
apps/web/dist
```

Set `VITE_API_BASE_URL=https://<render-api-host>/api/v1` at build time.

## Android build and physical installation

The APK build command is:

```bash
npm run mobile:android
```

The APK output is:

```text
apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

Before installing on a phone:

1. Deploy and test the API over HTTPS.
2. Set `VITE_API_BASE_URL` to the HTTPS API URL.
3. Build and synchronize Capacitor.
4. Build a production-signed Android release rather than a debug APK.
5. Connect the phone by USB.
6. Accept the USB debugging prompt on the phone.
7. Verify `adb devices -l` reports `device`, not `unauthorized` or `offline`.
8. Install with `adb install -r apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`.
9. Test login, logout, project creation, persistence, navigation, advanced sizing, and backend communication.

The current machine reports no connected ADB device. Installation could not be performed until a device is connected and authorized.

## Remaining deployment sequence

1. Obtain approved engineering data and methodology approval.
2. Provision staging PostgreSQL and backend/frontend environments.
3. Add production Render configuration and exact domains.
4. Configure secrets outside source control.
5. Run migrations and staging backup/restore validation.
6. Run complete browser desktop/mobile journeys.
7. Run external security and restore tests.
8. Configure HTTPS and mobile API URL.
9. Build and sign the Android release.
10. Install on a physical device and perform acceptance testing.
11. Review and approve external blockers before production launch.
