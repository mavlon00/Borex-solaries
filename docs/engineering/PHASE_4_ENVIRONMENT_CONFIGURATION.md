# Phase 4 Environment Configuration

## Required existing variables

- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `CSRF_SECRET`
- `CORS_ORIGINS`
- `COOKIE_SECURE`
- `COOKIE_SAME_SITE`

## PVGIS variables

- `PVGIS_BASE_URL`
- `PVGIS_TIMEOUT_MS`
- `PVGIS_CACHE_TTL_SECONDS`
- `PVGIS_MAX_RETRIES`

Defaults:

```text
PVGIS_BASE_URL=https://re.jrc.ec.europa.eu/api/v5_3
PVGIS_TIMEOUT_MS=10000
PVGIS_CACHE_TTL_SECONDS=86400
PVGIS_MAX_RETRIES=2
```

No PVGIS credential is required.

## Security

- Do not commit `.env`.
- Do not expose provider URLs or credentials to the frontend.
- Use production-specific CORS and cookie settings.
- Apply migrations only after backup and review.
- Do not reset or destructively migrate the production database.
