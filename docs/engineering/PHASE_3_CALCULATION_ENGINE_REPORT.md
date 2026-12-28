# Phase 3 Calculation Engine Report

**Status:** Advanced engine implemented  
**Phase 1 formulas:** Unchanged

## Engine architecture

Advanced calculations are isolated from React and HTTP controllers in:

- `shared/engine/advanced-types.ts`
- `shared/engine/advanced-validation.ts`
- `shared/engine/advanced-calculator.ts`
- `shared/engine/advanced-compatibility.ts`

The backend `EngineeringService` is authoritative and persists all inputs and outputs.

## Inverter requirements

Implemented:

- Continuous real power.
- Continuous apparent power when appliance power factors are available.
- Required surge power from the existing Phase 1 surge scenario.
- Required surge duration when starting durations are available.
- Battery-side continuous DC power and current.
- Battery-side peak DC power and current.

Missing selected-component data produces structured unavailable states.

## Battery requirements

Implemented explicit chain:

```text
AC backup energy
-> inverter efficiency once
-> battery discharge efficiency once
-> depth of discharge once
-> nominal battery energy
```

The engine also calculates usable energy, Ah, backup duration, and discharge power.

Battery charging efficiency is not applied to battery sizing.

## PV requirements

Implemented explicit boundaries:

- AC daytime demand.
- AC nighttime demand.
- Inverter conversion.
- Battery discharge.
- Battery charging.
- PV-side and wiring losses.
- Solar-resource output boundary.

The engine applies each factor exactly once and does not reapply a source-included loss.

## Result behavior

The result includes:

- Methodology version.
- Catalogue version.
- Requirements.
- Compatibility status.
- Warnings.
- Missing data.
- Source traceability.
- Selected component IDs.
- Calculation timestamp.

No verified component is selected because the catalogue is empty.
