# Phase 3 Task 01 — Engineering Audit

**Status:** Task 01 closed — implementation audit updated  
**Phase 1 formulas:** Locked and unchanged  
**Advanced calculations:** Implemented behind backend-authoritative APIs; production component selection remains data-blocked  
**Audit date:** 2026-12-27

## 1. Purpose and scope

This document audits the repository as it exists before Phase 3 Task 02. It records verified repository facts, existing calculation behavior, missing data, and the readiness of the foundation for advanced engineering calculations.

This audit does **not** approve advanced recommendations, add component specifications, or change Phase 1 formulas.

## 2. Repository evidence reviewed

The audit reviewed:

- `shared/engine/load-calculator.ts`
- `shared/engine/inverter-calculator.ts`
- `shared/engine/battery-calculator.ts`
- `shared/engine/solar-calculator.ts`
- `shared/engine/types.ts`
- `shared/engine/validation.ts`
- `shared/engine/engine.test.ts`
- `backend/src/persistence/calculation.service.ts`
- `backend/src/persistence/dtos/calculation.dto.ts`
- `backend/prisma/schema.prisma`
- `src/config/types.ts`
- `src/config/catalogues.ts`
- `src/config/validation.ts`
- `docs/CALCULATION_METHODOLOGY.md`
- `docs/PHASE_1_CALCULATION_ENGINE_REPORT.md`
- `docs/PHASE_1_ENGINEERING_CONFIGURATION_REPORT.md`
- `docs/PHASE_1_ENGINEERING_APPROVAL_REPORT.md`
- `docs/BOREX_ARCHITECTURE.md`

## 3. Verified existing implementation

### 3.1 Connected load

**Verified repository fact**

`calculateLoadSummary()` calculates:

```text
connectedLoadW = sum(quantity * unitWatts)
```

The result is in watts and is independent of operating schedule.

### 3.2 Simultaneous load

**Verified repository fact**

The engine supports two explicit modes:

- `includedInScenario: true/false`
- `demandFactor` from 0 to 1 when no inclusion scenario is supplied

For an inclusion scenario:

```text
simultaneousLoadW = sum(ratedPowerW * 1 or 0)
```

For demand-factor input:

```text
simultaneousLoadW = sum(ratedPowerW * demandFactor)
```

The current UI uses critical/occasional selection to create the inclusion scenario.

### 3.3 Daily energy consumption

**Verified repository fact**

The engine calculates:

```text
daytimeEnergyKwh = sum(quantity * unitWatts * daytimeHours / 1000)
nighttimeEnergyKwh = sum(quantity * unitWatts * nighttimeHours / 1000)
dailyEnergyKwh = daytimeEnergyKwh + nighttimeEnergyKwh
```

The engine validates that daytime plus nighttime usage does not exceed 24 hours and that at least one period is non-zero.

### 3.4 Starting surge

**Verified repository fact**

`calculateHighestSingleApplianceSurge()` evaluates each selected appliance as the starting appliance and adds:

```text
other selected active power
+ rated power * startingMultiplier
```

It returns the maximum scenario. It does not add the surge of every appliance.

The current implementation requires a starting multiplier to be at least 1.

### 3.5 Continuous power demand

**Verified repository fact**

The existing load engine does not directly return a named continuous power demand value. It returns:

- `connectedLoadW`
- `simultaneousLoadW`

The parameterized inverter function uses the selected appliance scenario to derive simultaneous real power.

### 3.6 Power factor handling

**Verified repository fact**

The appliance input model allows an optional power factor.

The inverter function requires a power factor for each selected appliance when calculating apparent power:

```text
apparentPowerVA += realPowerW / powerFactor
```

The load summary itself does not use power factor.

The current UI and catalogue do not supply verified power-factor values.

### 3.7 Existing validation

**Verified repository fact**

The shared validation layer rejects:

- Blank appliance names
- Non-integer or non-positive quantities
- Zero or negative unit watts
- Usage outside 0-24 hours
- Combined usage above 24 hours
- Zero usage in both periods
- Power factor outside `(0, 1]`
- Starting multiplier below 1
- Demand factor outside `[0, 1]`
- Invalid efficiency or derating values

The backend additionally validates request DTO shape and uses NestJS `ValidationPipe`.

### 3.8 Existing parameterized advanced functions

**Verified repository fact**

The shared engine already contains parameterized functions for:

- Inverter real/apparent power requirements
- Battery nominal/usable capacity and Ah conversion
- Battery backup duration and discharge compatibility
- PV capacity using either yield or PSH/performance ratio
- Panel count and estimated daily generation

These functions are existing Phase 1 engine capabilities. They are not yet connected to a verified component catalogue or to the backend's saved engineering-result workflow.

## 4. Existing advanced function audit

### 4.1 Inverter sizing

The existing `calculateInverterRequirements()`:

- Calculates simultaneous real power.
- Calculates apparent power using appliance power factors.
- Applies `outputDeratingFactor`.
- Accepts a separately calculated surge requirement.

The current function:

- Does not select a standard inverter rating.
- Does not verify surge duration.
- Does not verify manufacturer voltage, temperature, or operating constraints.
- Does not calculate a selected inverter's rated real-power capability from an approved rated power factor.
- Does not include a full warning/assumption structure.

### 4.2 Battery sizing

The existing `calculateBatteryRequirements()`:

- Calculates nominal kWh from backup energy, inverter efficiency, DoD, and discharge efficiency.
- Calculates usable kWh.
- Converts nominal kWh to Ah.
- Calculates estimated backup duration.
- Calculates maximum continuous discharge power from voltage and current.

The current function:

- Does not validate a battery/inverter voltage pair.
- Does not validate charge-current limits.
- Does not validate peak discharge duration.
- Does not validate BMS or communication compatibility.
- Does not model varying loads over time.
- Does not select a battery bank or series/parallel configuration.

### 4.3 Solar PV sizing

The existing `calculateRequiredPvCapacity()`:

- Supports a location daily-yield record.
- Supports a PSH and performance-ratio record.
- Calculates required PV energy.
- Calculates required kWp.
- Rounds panel count upward.
- Calculates installed kWp and expected daily generation.

The current function:

- Does not retrieve external solar data.
- Does not validate location or dataset metadata.
- Does not model seasonal variation.
- Does not validate panel temperature coefficients.
- Does not model MPPT voltage/current limits or string design.
- Does not select a controller or verify maximum PV input power.

## 5. Backend authority and persistence

**Verified repository fact**

The backend `CalculationService`:

- Accepts appliance inputs.
- Runs `calculateLoadSummary()` and `calculateHighestSingleApplianceSurge()`.
- Saves inputs, result, and methodology version to `CalculationSnapshot`.
- Enforces user ownership for project and calculation reads.
- Stores `methodologyVersion: "1.0.0"`.

The backend currently does **not** save inverter, battery, PV, compatibility, assumptions, warnings, or traceability output.

The database stores a calculation's raw JSON inputs and results. It does not yet have normalized component specifications or external solar-resource records.

## 6. Catalogue and data governance

**Verified repository fact**

The configuration layer separates:

- Verified records
- Provisional records
- Missing-data flags

Current catalogue state:

- Appliance presets are provisional legacy UI values.
- The inverter catalogue contains one provisional Victron candidate.
- Battery catalogue is empty.
- Panel catalogue is empty.
- Solar-resource records are empty.
- Loss-accounting boundary is unresolved.

The candidate Victron record is not approved production data. The repository's own source limitations state that surge duration, rated power factor, derating, and exact compatibility remain missing.

No Pylontech US5000 or exact Trina panel specification is populated.

## 7. Phase 1 formula lock

The following existing formulas must remain unchanged:

- Connected load
- Simultaneous load
- Daily, daytime, and nighttime energy
- Highest single-appliance surge scenario
- Existing input validation behavior

Task 02 must not alter these formulas or their test vectors.

## 8. Missing advanced methodology

The repository has formulas and parameter types, but it lacks an approved production methodology for:

- Selecting a standard inverter rating
- Applying temperature and operating derating
- Verifying surge duration
- Defining inverter rated power factor
- Selecting battery bank topology
- Applying battery charge/discharge limits
- Defining battery/inverter communication compatibility
- Defining a consistent PV loss boundary
- Selecting PV yield or PSH source
- Modeling seasonal variation
- Selecting panel arrays and controller limits
- Producing assumptions, warnings, and traceability

## 9. Foundation readiness

### Ready

- Independent shared TypeScript calculation modules
- Explicit units and TypeScript types
- Separate validation functions
- Deterministic load and surge calculations
- Parameterized inverter, battery, and PV functions
- Backend calculation persistence
- Methodology version field
- Source-confidence configuration structures

### Not ready

- Verified component catalogue
- Approved solar-resource record
- Approved loss-accounting boundary
- Standard product selection
- Compatibility orchestration
- Assumption/warning/traceability result schema
- External solar provider abstraction
- Backend authority for advanced results

## 10. Readiness decision

**Foundation status:** Partially ready for Task 02.

The independent calculation and persistence foundation is suitable for a controlled Task 02 design phase, but Task 02 must not claim production-ready sizing until:

1. Engineering methodology decisions are approved.
2. Required component fields and source governance are approved.
3. The advanced result schema includes assumptions, warnings, and traceability.
4. Missing-data behavior is defined.
5. A backend-authoritative orchestration boundary is approved.

## 11. Final implementation status

Phase 3 Task 01 is closed with the following repository facts:

- The shared engine now contains isolated advanced sizing and compatibility modules.
- The NestJS backend now exposes premium-entitled advanced engineering APIs.
- Prisma persists engineering calculations with optimistic `version` control.
- The frontend advanced sizing workflow calls the backend and displays unavailable states.
- The solar-provider contract exists, but no approved live provider is configured.
- The engineering catalogue remains empty.
- No verified inverter, battery, panel, controller, or solar-resource record was populated.

The implementation status is **SOFTWARE COMPLETE — DATA BLOCKED**.
