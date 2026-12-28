# Phase 3 — Calculation Validation Plan

**Status:** Implemented validation strategy  
**Implementation status:** Focused advanced tests added; external data gates remain blocked  
**Phase 1 regression:** Required to remain unchanged

## 1. Purpose

This plan defines how advanced calculations will be validated before Task 02 implementation can be approved.

It is intentionally independent of the implementation. Expected values must be calculated from traceable inputs and documented formulas, not from the code under test.

## 2. Test layers

### 2.1 Unit tests

Each calculation function will have isolated tests for:

- Happy path
- Boundary values
- Invalid input
- Unit conversion
- Rounding behavior
- Missing data
- Warning generation

### 2.2 Boundary tests

Boundary tests will cover:

- Zero and positive minimum values
- Maximum usage of 24 hours
- Combined day/night exactly 24 hours
- Combined day/night above 24 hours
- Power factor at `0`, just above `0`, and `1`
- Demand factor at `0` and `1`
- Efficiency at `0`, just above `0`, and `1`
- Voltage and current limits exactly at the required threshold
- Array voltage exactly at controller limits
- Panel count rounding at exact integer and fractional boundaries

### 2.3 Invalid input tests

The test suite will reject:

- Non-finite numbers, including `NaN` and positive/negative infinity
- Negative wattage and other negative physical quantities
- Non-integer quantity
- Usage outside 0-24 hours
- Combined usage above 24 hours
- Missing required power factor
- Power factor equal to `0`, less than `0`, greater than `1`, or non-finite
- Starting multiplier below 1
- Efficiency equal to `0`, less than `0`, greater than `1`, or non-finite
- Invalid voltage
- Invalid current
- Invalid solar yield
- Invalid performance ratio
- Missing source traceability
- Missing output boundary

The validation rules are:

- Efficiency: greater than zero and no greater than one.
- Power factor: greater than zero and no greater than one.
- Negative values: rejected.
- Non-finite values: rejected.
- Integer-only fields: rejected when non-integer.
- Unit and boundary fields: rejected when the required unit or output boundary is missing.

These rules validate the mathematical domain. They do not establish that a physical component supports a value. Component specification verification remains a separate gate.

### 2.4 Engineering consistency tests

The suite will verify:

- Daily energy equals day plus night energy.
- Connected load is independent of schedule.
- Simultaneous load does not exceed connected load.
- Apparent power is never lower than real power for a valid power factor.
- Required inverter capacity is not lower than the continuous requirement.
- Usable battery capacity does not exceed nominal capacity.
- Nominal battery Ah is consistent with kWh and voltage.
- Installed PV capacity is not lower than required kWp.
- Panel count is rounded upward.
- Compatibility failures are not returned as valid selections.

### 2.5 Compatibility tests

The suite will test:

- Inverter/battery voltage compatibility
- Battery continuous discharge power
- Battery peak discharge duration
- Battery charge-current limit
- Inverter supported battery voltage set
- Array Voc at minimum temperature
- Array Vmp at operating temperature
- MPPT voltage range
- MPPT current limit
- Maximum PV input power
- Series and parallel topology
- Controller operating limits

Compatibility tests must be separated from component specification tests.

**Component specification tests** verify that a record contains:

- Exact model and source
- Required ratings
- Required operating limits
- Source revision
- Verification status

**System compatibility tests** verify that selected components can work together:

- Inverter/battery voltage
- Battery continuous and peak power
- Battery-side inverter power limitations
- Charge-current limit
- Battery topology
- Array/controller voltage, current, and power
- Series/parallel topology
- Temperature-adjusted array limits

A specification-valid record may fail compatibility. A compatibility pass does not verify a provisional specification.

### 2.6 Energy-boundary and exact-once tests

Battery-sizing tests must use the named chain:

```text
AC load energy
  -> inverter conversion
  -> battery discharge
  -> depth of discharge
  -> nominal battery energy
```

The tests must verify:

- Inverter efficiency is applied exactly once.
- Battery discharge efficiency is applied exactly once.
- DoD is applied exactly once.
- Battery charging efficiency is not applied to battery sizing.
- Usable energy equals nominal energy multiplied by DoD.
- A factor is not applied both as a separate efficiency and inside a combined round-trip factor.

PV-sizing tests must use the named chain:

```text
AC daytime demand
  -> inverter conversion
  -> PV-side and wiring losses

AC nighttime demand
  -> inverter conversion
  -> battery discharge
  -> battery charging
  -> PV-side and wiring losses
```

The tests must verify:

- Inverter efficiency is applied exactly once for daytime and nighttime AC loads.
- Battery discharge efficiency is applied exactly once for nighttime demand.
- Battery charging efficiency is applied exactly once for nighttime demand.
- PV-side and wiring losses are applied exactly once.
- A solar-resource record that already includes a loss is not subjected to a second Borex factor.
- A source that represents AC output does not receive another inverter-efficiency factor.
- A source that represents panel/DC output receives the approved PV-side and wiring factors.
- The source output boundary is included in the deterministic input and traceability record.

The test fixture must identify every factor, its boundary, its source, and whether it is already included by the selected solar-resource record.

### 2.7 Phase 1 regression tests

The existing Phase 1 tests must remain unchanged.

Required regression vectors:

- 665 W connected load
- 120 W television for 5 hours equals 0.6 kWh
- Day/night energy sum equals daily energy
- Explicit inclusion scenario
- Demand-factor scenario
- Highest realistic single-appliance surge
- Existing validation behavior
- Methodology version `1.0.0`

### 2.8 Known-answer calculations

Known-answer tests must use independent hand calculations or approved engineering references.

They must include:

- Connected load
- Day/night energy
- Real/apparent power
- Inverter derating
- Battery nominal/usable capacity
- Battery Ah conversion
- Backup duration
- Battery discharge power
- PV yield sizing
- PSH/performance-ratio sizing
- Panel count
- Expected daily generation

No expected value may be generated by the function under test.

### 2.9 Missing solar-resource tests

The suite must verify:

- Missing location returns unavailable.
- Missing dataset version returns unavailable.
- Missing output boundary returns unavailable.
- Missing yield or PSH returns unavailable.
- No universal Nigerian fallback is silently used.
- NASA POWER is not accepted as direct PV yield.
- A source-specific warning is returned.

Solar-resource tests must also verify:

- The source output boundary is explicit.
- Included losses are recorded.
- Excluded losses are recorded.
- PV-side and wiring losses are applied only if not included by the source.
- Inverter efficiency is not applied again when the source already represents AC output.
- Battery charging and discharging losses are applied only at their named boundaries.

### 2.10 Component validation tests

The suite must verify:

- Missing manufacturer or exact model is rejected.
- Missing datasheet revision is rejected.
- Missing required electrical rating is rejected.
- Provisional data is not used for a production recommendation.
- Verified data is linked to source metadata.
- Unsupported regional variant is rejected.
- Missing surge duration is not treated as verified.
- Missing power factor is not treated as 1.

Inverter validation tests must additionally verify:

- Surge duration is present at the stated surge power.
- Continuous apparent-power rating is present.
- Rated power factor is present when required for kW/kVA conversion.
- Temperature derating is present or an approved no-derating rule is documented.
- Battery-side continuous power is present.
- Battery-side peak power and duration are present.
- Battery-side current limitations are present.
- The selected inverter's battery-side limits are tested against the battery bank.

The test suite must distinguish:

- A mathematically valid inverter requirement
- A specification-verified inverter record
- A compatibility-verified inverter/battery system

## 3. Proposed known-answer vectors

The following vectors are traceable to repository tests or to independently calculated hand results. Every vector contains explicit units, assumptions, expected results, and traceability.

### 3.0 Traceability fields

Each known-answer vector must record:

- Vector ID
- Input source
- Formula source
- Expected-result source
- Unit for every input and output
- Assumptions
- Whether the input is synthetic or a real component record
- Independent calculation method
- Review status

No real-world component specification may be inferred from a synthetic test.

### 3.1 Connected load

**Vector:** `P1-CONNECTED-01`  
**Traceability:** repository `engine.test.ts`; independently hand-calculated  
**Units:** watts  
**Assumptions:** quantities and unit wattages are exact; no schedule or power factor is involved.

```text
10 x 12 W + 3 x 75 W + 1 x 120 W + 1 x 200 W
= 665 W
```

**Independent expected result:** `665 W`

### 3.2 Daily energy

**Vector:** `P1-ENERGY-01`  
**Traceability:** repository `engine.test.ts`; independently hand-calculated  
**Units:** watts, hours, kWh  
**Assumptions:** 120 W is a constant rated power for 5 hours.

```text
120 W x 5 hours / 1000
= 0.6 kWh
```

**Independent expected result:** `0.6 kWh`

### 3.3 Day/night energy

**Vector:** `P1-DAY-NIGHT-01`  
**Traceability:** repository `engine.test.ts`; independently hand-calculated  
**Units:** watts, hours, kWh  
**Assumptions:** two appliances are constant at 100 W; day and night durations are separate.

```text
2 x 100 W x 3 daytime hours / 1000 = 0.6 kWh
2 x 100 W x 2 nighttime hours / 1000 = 0.4 kWh
total = 1.0 kWh
```

**Independent expected results:** `0.6 kWh daytime`, `0.4 kWh nighttime`, `1.0 kWh daily`

### 3.4 Surge scenario

**Vector:** `P1-SURGE-01`  
**Traceability:** repository `engine.test.ts`; independently hand-calculated  
**Units:** watts  
**Assumptions:** refrigerator is the starting appliance; television is other active load; no surge-duration rule is applied.

```text
200 W refrigerator x 3 starting multiplier
+ 120 W television
= 720 W
```

**Independent expected result:** `720 W`

### 3.5 Inverter requirement

**Vector:** `P3-INVERTER-01`  
**Traceability:** repository `engine.test.ts`; independently hand-calculated  
**Units:** watts, VA, dimensionless factors  
**Assumptions:** 2000 W real power, appliance power factor 0.8, output derating 0.8; synthetic mathematical inputs only.

For 2000 W real power, power factor 0.8, and derating 0.8:

```text
minimumContinuousRealPowerW = 2500 W
minimumContinuousApparentPowerVA = 3125 VA
```

**Independent expected results:** `2500 W continuous real power`, `3125 VA continuous apparent power`

### 3.6 Battery requirement

**Vector:** `P3-BATTERY-01`  
**Traceability:** repository `engine.test.ts`; independently hand-calculated  
**Units:** kWh, Ah, V, W, hours, dimensionless factors  
**Assumptions:** 5 kWh AC backup energy; 90% inverter efficiency; 80% DoD; 95% battery discharge efficiency; 48 V nominal battery voltage; 1 kW average AC load; synthetic mathematical inputs only.

For 5 kWh backup, 90% inverter efficiency, 80% DoD, 95% discharge efficiency:

```text
nominalCapacityKwh =
  5 / (0.9 * 0.8 * 0.95)
```

**Independent expected results:**

```text
nominalCapacityKwh = 7.3099415205 kWh
usableCapacityKwh = 5.8479532164 kWh
nominalCapacityAh = 152.2904483431 Ah
estimatedBackupHours = 5.0 hours
```

The expected backup duration is independently calculated as:

```text
usableCapacityKwh * 0.95 * 0.9 / 1 kW
= 5.0 hours
```

The vector does not assert a real Pylontech or other component specification.

### 3.7 PV requirement

**Vector:** `P3-PV-01`  
**Traceability:** synthetic proposed-boundary vector; independently hand-calculated  
**Units:** kWh, kWp, kWh/kWp/day, W, dimensionless factors  
**Assumptions:** 3 kWh AC daytime demand; 2 kWh AC nighttime demand; 90% inverter efficiency; 90% battery discharge efficiency; 90% battery charging efficiency; 85% PV-side efficiency; 98% wiring efficiency; 4 kWh/kWp/day solar yield at a panel/DC boundary before PV-side and wiring losses; 550 W panel; synthetic mathematical inputs only.

For 3 kWh daytime, 2 kWh nighttime, and the explicit factor chain above:

```text
daytimePvEnergyKwh = 3 / 0.9
nighttimePvEnergyKwh =
  2 / (0.9 * 0.9 * 0.9)
requiredPvEnergyKwh =
  (daytimePvEnergyKwh + nighttimePvEnergyKwh)
  / (0.85 * 0.98)
requiredPvCapacityKwp =
  requiredPvEnergyKwh / 4
```

**Independent expected results:**

```text
requiredPvEnergyKwh = 7.2950991096 kWh
requiredPvCapacityKwp = 1.8237747774 kWp
panelCount = 4 panels
installedCapacityKwp = 2.2 kWp
estimatedDailyGenerationKwh = 8.8 kWh
```

This vector is a mathematical known answer only. It does not approve a real solar-resource record or a real panel specification. The 90% inverter, battery discharge, and battery charging factors; 85% PV-side factor; and 98% wiring factor are synthetic assumptions.

### 3.8 Battery-side power limitation

**Vector:** `P3-BATTERY-POWER-01`  
**Traceability:** repository `engine.test.ts`; independently hand-calculated  
**Units:** V, A, W  
**Assumptions:** 48 V battery, 100 A continuous discharge limit, 5000 W inverter DC requirement; synthetic mathematical inputs only.

```text
maximumContinuousDischargePowerW = 48 V * 100 A
= 4800 W
```

**Independent expected result:** `4800 W`  
**Compatibility result:** incompatible because `4800 W < 5000 W`.

This vector tests a battery-side power limitation. It does not verify a real battery model.

## 4. Traceability requirements

Every test fixture must identify:

- Source of input
- Unit
- Formula version
- Whether the input is approved or synthetic
- Whether the expected answer was independently calculated
- Whether the test is a regression, boundary, or known-answer test

Synthetic test inputs are acceptable for mathematical validation but must not be presented as real-world component specifications.

## 5. Determinism and reproducibility

The same:

- Inputs
- Methodology version
- Catalogue version
- Solar-resource record
- Loss boundary

must produce the same output.

Tests must verify:

- Repeated calls produce identical values.
- Rounding is deterministic.
- Object key order does not affect output.
- Timestamp is excluded from deterministic comparison.
- Warnings and assumptions are stable.

## 6. Result and traceability tests

Advanced result tests must verify:

- `methodologyVersion` is present.
- Every selected component ID exists.
- Every source reference is present.
- Every assumption is identified.
- Every warning is explicit.
- Missing data produces a structured unavailable result.
- No result contains guessed values.
- The result distinguishes requirement from selected component.

## 7. Backend authority tests

The backend test suite must verify:

- The backend is the authoritative calculation path.
- The frontend cannot submit a precomputed advanced result as trusted truth.
- Saved advanced results preserve inputs and methodology.
- Unauthorized users cannot read or modify calculations.
- A stale calculation version cannot overwrite a newer result.
- Missing component data returns a controlled error.
- Invalid DTO values are rejected before calculation.

## 8. Test execution gates

Before Task 02 implementation is accepted:

1. Phase 1 regression suite passes.
2. Advanced unit suite passes.
3. Boundary and invalid-input suite passes.
4. Compatibility suite passes.
5. Missing-data suite passes.
6. Backend authority suite passes.
7. Frontend build passes.
8. Backend build passes.
9. Independent engineering review accepts known-answer vectors.

## 9. Tests explicitly not authorized

The following must not be used as engineering evidence:

- A result generated by the implementation under test and copied into an expected value
- A guessed component wattage
- A guessed battery DoD
- A guessed inverter efficiency
- A guessed solar-resource value
- A universal Nigerian PSH value
- A fabricated manufacturer specification
- A live external API response without source and dataset metadata

## 10. Open validation decisions

- Which known-answer vectors require external engineering review.
- Whether PVGIS test fixtures may be stored as approved source snapshots.
- Whether exact Pylontech and Trina records will be approved.
- Whether array topology validation is included in Task 02 or later.
- Whether seasonal output validation is included in the initial advanced engine.

## 11. Implemented test coverage

The repository now includes focused tests for:

- Independently calculated battery requirements.
- Exact-once PV factor application.
- Source-included inverter-factor exclusion.
- Non-finite and out-of-range efficiency rejection.
- Synthetic verified component compatibility.
- Provisional component rejection.
- Temperature-adjusted panel/controller array checks.
- Backend authoritative persistence and stale-version rejection.

The existing Phase 1 test suite remains unchanged.
