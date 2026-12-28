# Render Deployment Guide

Render deployment is prepared for manual setup but is not deployed.

## Backend Web Service

- Repository: the Borex Solaris GitHub repository
- Runtime: Node
- Root: repository root
- Build command: `npm ci && npm run backend:prisma:generate && npm run build:api && npm run backend:migrate:deploy`
- Start command: `npm run backend:start`
- Health check: `/api/v1/health/ready`

Create a PostgreSQL database and set `DATABASE_URL` to its internal URL. Configure secrets from `apps/api/.env.example`; never place real values in the repository.

## Frontend Static Site

- Build command: `npm ci && npm run build:web`
- Publish directory: `apps/web/dist`
- Set `VITE_API_BASE_URL` to the deployed HTTPS API URL before building.

## Required production checks

- `NODE_ENV=production`
- Required CORS origin
- Secure random JWT and CSRF secrets
- Secure HTTPS cookies
- Valid database URL
- Migration status
- Health endpoint
- Staging smoke test

No deployment credentials or production secrets are stored in this repository.
