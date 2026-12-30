# Render Deployment Guide

`render.yaml` defines the Render backend and database services. The production
frontend is hosted separately on Cloudflare Pages.

## Backend Web Service

- Repository: the Borex Solaris GitHub repository
- Runtime: Node
- Root: repository root
- Build command: `npm ci --include=dev && npm run build:api`
- Start command: `npm run backend:start` (applies pending migrations before starting the API)
- Health check: `/api/v1/health/ready`

Create a PostgreSQL database and set `DATABASE_URL` to its internal URL. Configure secrets from `apps/api/.env.example`; never place real values in the repository.

For the deployed Cloudflare Pages site, configure:

- `CORS_ORIGINS=https://app.borexsolaris.com`
- `FRONTEND_URL=https://app.borexsolaris.com`
- `COOKIE_SECURE=true`
- `COOKIE_SAME_SITE=lax`
- `COOKIE_DOMAIN` unset (use host-only cookies)
- `PASSWORD_RESET_URL=https://app.borexsolaris.com/reset-password`
- `GOOGLE_CALLBACK_URL=https://api.borexsolaris.com/api/v1/auth/google/callback`

Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in Render, not in the
frontend. Keep the existing credentials. In Google Cloud Console, use the
existing Web application client, add `https://app.borexsolaris.com` as an
authorized JavaScript origin, and add the exact callback URL above as an
authorized redirect URI. The callback route is `/api/v1/auth/google/callback`.

The frontend and API use different origins but are same-site HTTPS subdomains
of `borexsolaris.com`. `SameSite=Lax` permits these same-site credentialed
fetches and the top-level Google OAuth callback. Keep refresh and CSRF cookies
host-only by leaving `COOKIE_DOMAIN` unset; the browser sends them to the API
host, and frontend requests must use `credentials: include`.

## Frontend Static Site

- Build command: `npm ci && npm run build:web`
- Publish directory: `apps/web/dist`
- Set `VITE_API_BASE_URL=https://api.borexsolaris.com/api/v1` before building.

## Required production checks

- `NODE_ENV=production`
- Required CORS origin
- Secure random JWT and CSRF secrets
- Secure HTTPS cookies
- Valid database URL
- Migration status
- Health endpoint
- Staging smoke test

Render Free does not provide a pre-deploy command or service shell. The
`backend:start` script runs `migrate deploy` and uses `&&`, so NestJS does not
start if migration deployment fails. Keep the Free service single-instance
and do not run another migration process concurrently with startup. Confirm
deploy logs report successful migration application. A healthy database
connection alone does not prove that auth migrations such as `OAuthState` and
`EmailVerificationToken` have been applied.

No deployment credentials or production secrets are stored in this repository.
