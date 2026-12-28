# Phase 3 Compatibility Validation Report

**Status:** Compatibility framework implemented  
**Verified component records:** None

## Specification verification

Separate validators exist for:

- Inverter
- Battery
- Solar panel
- Solar controller

The validators require:

- Exact identity.
- Official source.
- Document revision.
- Required electrical ratings.
- Required operating limits.
- Verified status.

Provisional records are not accepted for a production compatibility result.

## Inverter/battery compatibility

Implemented checks:

- Battery nominal voltage support.
- Continuous discharge power.
- Peak discharge power.
- Peak duration.
- Charge-current limit.

Missing specifications return `UNAVAILABLE`.

## Panel/controller compatibility

Implemented checks:

- Temperature-adjusted array Voc.
- Temperature-adjusted array Vmp.
- MPPT voltage range.
- Array current.
- Controller maximum input current.
- Array power.
- Controller maximum PV input power.
- Panel maximum system voltage.

Missing specifications or array configuration return `UNAVAILABLE`.

## Compatibility semantics

- `PASS`: all required checks passed.
- `FAIL`: an explicit physical limit was exceeded.
- `UNAVAILABLE`: required specification or operating condition is missing.

An unavailable check never becomes a pass.
