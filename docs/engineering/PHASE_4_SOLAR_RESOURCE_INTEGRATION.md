# Phase 4 Solar Resource Integration

## Provider

Primary provider: JRC PVGIS 5.3.

- Official API documentation: https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-5/api-non-interactive-service_en
- API entry point: https://re.jrc.ec.europa.eu/api/v5_3/PVcalc

## Implemented behavior

- Location validation.
- Official API request with `PVcalc`.
- `PVGIS-SARAH3` radiation database.
- 1 kWp reference system.
- 14% system-loss configuration.
- `crystSi` technology.
- Free-standing mounting.
- Optimal inclination.
- JSON output.
- Response validation.
- Monthly and annual consistency checks.
- Cache with location, provider, dataset, and configuration key.
- Cache expiry metadata.
- Timeout and retry policy.
- 429/529/5xx retry handling.
- Controlled unavailable state.

## Current live status

The official PVGIS endpoint redirected to JRC's temporary-unavailability page during live verification.

Live response:

```text
PVGIS redirected to its temporary-unavailability page.
```

No synthetic yield was used.

## Output boundary

PVGIS `PVcalc` is normalized as:

- Output boundary: `ac-after-inverter`
- Included losses: PV-side, wiring, inverter, and system-loss configuration.
- Excluded losses: battery charging and battery discharge.

The advanced engine does not reapply inverter or PV-side/wiring factors for this output boundary.

## Cache

Cache table: `SolarResourceCache`.

Cache key:

- Provider.
- Latitude.
- Longitude.
- Dataset/configuration hash.

Errors are never cached as valid solar data.

## Fallback

Global Solar Atlas is not integrated because its supported data-access and loss boundary are not approved.

NASA POWER is not treated as direct PV yield.
