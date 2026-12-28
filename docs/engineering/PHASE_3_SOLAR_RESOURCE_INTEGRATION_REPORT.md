# Phase 3 Solar Resource Integration Report

**Status:** Provider abstraction implemented; live integration blocked  
**PVGIS integration:** Not implemented  
**Global Solar Atlas integration:** Not implemented  
**NASA POWER direct-yield use:** Not implemented

## Provider contract

The backend defines a `SolarResourceProvider` contract and an `UnavailableSolarProvider`.

The provider result supports:

- Available resource with explicit source metadata and output boundary.
- Controlled unavailable result with a reason.

## Controlled unavailable behavior

The backend returns:

- A structured unavailable solar-resource status.
- A useful explanation.
- No fabricated location yield.
- No universal Nigerian PSH fallback.

## Required approval before live integration

- Approve PVGIS 5.3 or a later explicitly named version.
- Verify API contract and output boundary.
- Verify dataset period and revision.
- Verify tilt, azimuth, module technology, and losses.
- Approve cache and freshness metadata.
- Approve Global Solar Atlas fallback rules.
- Approve NASA POWER conversion rules if used.

No external provider is called in the current implementation.
