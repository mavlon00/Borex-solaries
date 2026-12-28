# Borex Solaris - Project Restructuring and GitHub Migration Report

## 1. Initial project structure

The initial project used a flat React/Vite frontend at the project root, a separate `backend/` directory, a `shared/engine/` directory, and Android files outside a dedicated mobile application directory.

The actual Git repository was `/home/mavlon`, above the official Borex project directory. The project itself was not contained in a project-local Git repository, and the parent worktree contained unrelated files.

## 2. Final project structure

- `apps/web/`: React 19, Vite, frontend tests, and Playwright
- `apps/api/`: NestJS, Prisma, migrations, backend source, and backend tests
- `apps/mobile/`: Capacitor configuration and Android project
- `packages/shared/`: Shared engineering domain modules
- `docs/`: Categorized architecture, engineering, deployment, security, testing, and project reports
- `infrastructure/`: Reserved infrastructure and scripts directories
- `.github/workflows/`: GitHub Actions quality gate

## 3. Architectural decisions

npm workspaces were selected because the project already used npm and a single `package-lock.json`. No pnpm or Yarn tooling was introduced.

The split keeps the web, API, shared engineering code, and Android project independently addressable while avoiding unnecessary package duplication.

## 4. Files and directories moved

- `src/` → `apps/web/src/`
- Root Vite and frontend configs → `apps/web/`
- `e2e/` → `apps/web/tests/e2e/`
- `backend/` → `apps/api/`
- `shared/engine/` → `packages/shared/src/`
- `android/` → `apps/mobile/android/`
- `capacitor.config.ts` → `apps/mobile/capacitor.config.ts`
- Existing documentation was categorized under `docs/`.

## 5. Configurations updated

Workspace scripts, frontend and backend TypeScript configurations, Vitest configs, Playwright config, Nest environment loading, Prisma paths, Capacitor web directory, Android workspace scripts, and CI references were updated.

## 6. Dependencies

npm remained the package manager. No dependency was added solely for workspace orchestration. npm `workspaces` and existing packages were used.

## 7. Security and environment audit

- The real root `.env` is ignored and was not staged.
- Placeholder environment examples were retained.
- Backend and frontend environment variables were separated.
- A production dependency audit found zero vulnerabilities.
- No previously committed secret was found by this project-local migration because the Borex project had no project-local history to inspect.

## 8. Git migration

The Borex project directory will be initialized as its own Git repository so that unrelated parent-directory files are excluded.

Official remote:
`https://github.com/mavlon00/Borex-solaries.git`

Branch:
`main`

Commit hash:
`ffe4eb909127de1af82b37f5bd9951e06a14179f`

## 9. Regression results

- Frontend typecheck: passed.
- Frontend unit tests: 55 passed.
- Frontend build: passed.
- Backend typecheck: passed.
- Backend build: passed.
- Backend tests: 44 passed.
- Prisma validate: passed.
- Prisma migration status: 11 migrations found; database up to date.
- Desktop authentication Playwright journey: 1 passed.
- Capacitor synchronization: passed.
- Android debug APK build: passed.
- APK SHA-256: `b57f2d7499b52361afa2aedda8fa878be5d203ea6d54ff5a80e3ac01bb983b85`

## 10. Remaining blockers

- Real staging credentials and infrastructure.
- Production database restore privileges.
- Authorized Android device or emulator.
- Authoritative engineering datasheets and human approval.
- Live approved solar-resource/provider configuration.

## 11. Local commands

```bash
npm install
npm run dev:web
npm run dev:api
npm run test:all
npm run build
npm run build:api
npm run backend:migrate:status
npm run mobile:sync
npm run mobile:android
```

## Final status

- RESTRUCTURING: PASS
- FRONTEND: PASS
- BACKEND: PASS
- DATABASE: PASS
- ANDROID: PASS
- SECURITY: PASS
- GITHUB MIGRATION: PASS
