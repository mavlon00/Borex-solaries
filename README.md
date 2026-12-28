# Borex Solaris

Borex Solaris is a solar load-estimation and advanced-sizing application built with React, NestJS, PostgreSQL, and Capacitor.

## Core capabilities

- Phase 1 load, inverter, battery, and solar estimation
- Backend-authoritative advanced solar-system sizing
- User-owned projects, appliances, calculations, and notes
- Authentication, refresh sessions, password reset, and subscription entitlement gates
- Versioned engineering catalogue and controlled production-eligibility states
- Desktop and mobile browser interfaces
- Capacitor Android packaging

## Technology stack

- React 19 and TypeScript
- Vite
- NestJS 11
- Prisma 6.5
- PostgreSQL
- Vitest and Playwright
- Capacitor 9

## Architecture

```text
apps/
  web/          React/Vite application
  api/          NestJS/Prisma API
  mobile/       Capacitor configuration and Android project
packages/
  shared/       Shared engineering domain modules
docs/
  architecture/
  engineering/
  deployment/
  security/
  testing/
  project-reports/
infrastructure/
.github/workflows/
```

## Prerequisites

- Node.js 24
- npm
- PostgreSQL
- Android SDK and Java for Android builds

## Installation

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Configure the placeholders in the application environment files. Never commit real credentials.

## Local development

```bash
npm run dev:web
npm run dev:api
npm run backend:migrate:deploy
npm run backend:migrate:status
```

The frontend is served by Vite and the API by NestJS. The default API URL is `http://127.0.0.1:3001/api/v1`.

## Testing

```bash
npm run test:web
npm run test:api
npm run test:all
npm run test:e2e
npm run typecheck
```

## Builds

```bash
npm run build:web
npm run build:api
npm run mobile:sync
npm run mobile:android
```

The Android debug APK is generated at `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk` after a successful build.

## Database

```bash
npm run backend:prisma:validate
npm run backend:prisma:generate
npm run backend:migrate:dev
npm run backend:migrate:deploy
npm run backend:migrate:status
```

## Current status

The application retains Phase 1 methodology `1.0.0`. Production component recommendations remain blocked until authoritative specifications and engineering approval are available. Live staging and physical Android device acceptance require external infrastructure and credentials.
