# Phase 4 Testing Report

## Actual test results

### Frontend

Command:

```text
DATABASE_URL= npm test
```

Result:

- 16 test files passed.
- 4 test files skipped.
- 69 tests passed.
- 15 tests skipped.

Database integration suites were excluded from the frontend test command.

### Backend

Command:

```text
DATABASE_URL=postgresql://borex:borex_local_dev@localhost:5432/borex_solaris?schema=public npm run backend:test
```

Result:

- 13 test files passed.
- 37 tests passed.

The backend run included authentication, persistence, subscriptions, catalogue, provider, ownership, and Phase 3 regression tests.

## Added Phase 4 tests

- Catalogue verified-component publication.
- Verified-component missing-field rejection.
- Duplicate model-key rejection.
- Admin role authorization.
- PVGIS valid response normalization.
- Invalid response rejection.
- Cache hit behavior.
- Rate-limit retry.
- Timeout handling.
- Frontend advanced request construction.

## Builds and type checks

Passed:

- `npm run build`
- `npm run backend:build`
- `npm run backend:typecheck`
- `npm run backend:migrate:deploy`

The frontend build emitted a large-chunk warning but completed successfully.

## Live API verification

Verified:

- Public catalogue endpoint returned HTTP 200.
- Catalogue contained 4 official-source component records.
- PVGIS provider status returned `unavailable`.
- Provider reason: `PVGIS redirected to its temporary-unavailability page.`
- Advanced calculation endpoint returned HTTP 201.
- Eligibility was `SOLAR_RESOURCE_UNAVAILABLE`.

## Not executed

- Browser automation.
- Live PVGIS successful response because the official service was unavailable.
- External engineering approval of the final methodology.
- External approval of the provisional inverter, battery, and controller records.
