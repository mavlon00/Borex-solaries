# Phase 3 Test Results

## Actual test results

### Frontend tests

Command:

```text
DATABASE_URL= npm test
```

Result:

- 13 test files passed
- 4 test files skipped
- 59 tests passed
- 15 tests skipped

This run excluded database integration suites from the frontend test command.

### Backend tests

Command:

```text
DATABASE_URL=postgresql://borex:borex_local_dev@localhost:5432/borex_solaris?schema=public npm run backend:test
```

Result:

- 10 test files passed
- 27 tests passed

The backend run included authentication, persistence, subscription, engineering, and existing regression tests.

### Type checking and builds

Passed:

- `npm run backend:typecheck`
- `npm run backend:build`
- `npm run build`
- `npm run backend:migrate:deploy`

The frontend build emitted a large-chunk warning but completed successfully.

## Live API smoke test

Verified:

- Registration returned `201`.
- Trial activation returned `201`.
- Advanced engineering calculation returned `201`.
- Result status was `unavailable`.
- Methodology version was `3.0.0-draft`.

## Test coverage added

- Independent battery known-answer calculation.
- Exact-once PV factor application.
- Source-included inverter-factor exclusion.
- Non-finite and out-of-range efficiency rejection.
- Synthetic verified compatibility pass.
- Provisional component rejection.
- Temperature-adjusted panel/controller checks.
- Backend persistence and stale-version rejection.
- Frontend advanced request contract.

## Not executed

- Browser-level UI automation.
- Live PVGIS/Global Solar Atlas API calls.
- Live manufacturer datasheet verification.
- External engineering approval of synthetic assumptions.
