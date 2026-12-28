# Phase 4 API Documentation

## Engineering calculations

Premium-protected:

- `POST /api/v1/engineering/calculations`
- `GET /api/v1/engineering/calculations`
- `GET /api/v1/engineering/calculations/:id`
- `PATCH /api/v1/engineering/calculations/:id`
- `POST /api/v1/engineering/solar-resource`
- `GET /api/v1/engineering/solar-provider/status`

## Catalogue lookup

Public:

- `GET /api/v1/engineering/catalogue`
- `GET /api/v1/engineering/catalogue/components/:id`

## Administrative catalogue management

JWT + `ADMIN` role required:

- `POST /api/v1/engineering/catalogue/components`
- `PATCH /api/v1/engineering/catalogue/components/:id`
- `POST /api/v1/engineering/catalogue/components/:id/deprecate`

## Calculation persistence

Engineering calculations persist:

- Inputs.
- Assumptions.
- Result.
- Methodology version.
- Catalogue version.
- Component snapshot.
- Solar-resource reference.
- Status.
- Optimistic version.

## Security

- JWT authentication.
- Premium entitlement for advanced user features.
- `ADMIN` role for catalogue mutation.
- Ownership checks.
- Optimistic concurrency.
- No arbitrary external URL input.
- Provider credentials remain server-side.
