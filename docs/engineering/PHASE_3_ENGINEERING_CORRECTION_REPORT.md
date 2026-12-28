# Phase 3 Engineering Documentation Correction Report

**Status:** Documentation correction complete  
**Implementation status:** No advanced calculations implemented  
**Catalogue status:** No catalogue records populated

## Corrections made

### Engineering Data Requirements

- Separated component specification verification from system compatibility verification.
- Added a distinct mathematical-validity versus physical-support requirement.
- Expanded inverter data requirements to include:
  - Continuous VA
  - Surge duration
  - Temperature derating
  - Battery-side continuous power
  - Battery-side peak power and duration
  - Battery-side current limitations
- Added explicit battery sizing boundaries:
  - AC load energy
  - Inverter conversion loss
  - Battery discharge loss
  - Depth of discharge
  - Nominal battery energy
- Added explicit PV sizing boundaries:
  - AC daytime demand
  - AC nighttime demand
  - Battery charging and discharging losses
  - Inverter efficiency
  - PV-side and wiring losses
  - Solar-resource output boundary
- Added an exact-once efficiency rule and source-boundary loss accounting.
- Added separate component-specification and system-compatibility approval gates.

### Calculation Validation Plan

- Corrected numeric validation rules:
  - Efficiency: `0 < efficiency <= 1`
  - Power factor: `0 < powerFactor <= 1`
  - Negative and non-finite values rejected
- Added separate component specification and system compatibility test layers.
- Added battery and PV energy-boundary tests.
- Added exact-once efficiency tests for inverter, battery charge/discharge, PV-side, and wiring factors.
- Expanded inverter validation tests for surge duration, continuous VA, temperature derating, and battery-side power limitations.
- Expanded every known-answer vector with:
  - Explicit units
  - Assumptions
  - Independently calculated expected results
  - Traceability
- Added a battery-side power limitation vector.
- Kept the Phase 1 regression vectors and existing test expectations unchanged.

## Restrictions preserved

- No advanced calculation code was added.
- No Phase 1 formula was changed.
- No catalogue was populated.
- No PVGIS, Global Solar Atlas, or NASA POWER integration was added.
- No dashboard, subscription, or payment behavior was changed.

## Engineering review items

The documents now require review and approval of:

- Battery and PV energy-boundary definitions.
- Exact-once loss-factor composition.
- Solar-resource output boundaries.
- Inverter surge-duration and temperature-derating requirements.
- Battery-side continuous and peak power requirements.
- The proposed known-answer vectors and their synthetic assumptions.

The documents are ready for engineering review and remain audit/design artifacts only.
