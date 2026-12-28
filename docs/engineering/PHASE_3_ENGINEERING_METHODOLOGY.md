# Phase 3 — Engineering Methodology

**Status:** Final implementation methodology — engineering data gates remain blocked  
**Implementation status:** Backend-authoritative calculation modules implemented  
**Phase 1 formulas:** Locked and unchanged  
**Methodology version:** `1.0.0` remains the Phase 1 baseline

## 1. Document status

This document distinguishes:

- **Verified facts:** statements supported by the repository.
- **Proposed formulas:** formulas recommended for approval.
- **Engineering assumptions:** values or boundaries that require explicit approval.
- **Unresolved decisions:** choices that cannot be made from current data.
- **Missing data:** component or solar-resource fields not available.

No formula in this document is authorized for production use until approved.

## 2. Calculation sequence

The proposed advanced calculation pipeline is:

1. Validate appliance inputs.
2. Calculate connected load.
3. Calculate simultaneous load.
4. Calculate day/night and daily energy.
5. Calculate highest realistic starting-surge scenario.
6. Calculate continuous real power and apparent power.
7. Apply approved inverter derating.
8. Select a compatible inverter standard rating.
9. Calculate required battery energy and bank configuration.
10. Validate battery discharge and voltage compatibility.
11. Retrieve approved location-specific solar data.
12. Calculate required PV capacity and panel count.
13. Validate PV array/controller compatibility.
14. Return result, assumptions, warnings, source traceability, and methodology version.

## 3. Phase 1 baseline

The following existing formulas are unchanged:

```text
connectedLoadW = sum(quantity * unitWatts)
daytimeEnergyKwh = sum(quantity * unitWatts * daytimeHours / 1000)
nighttimeEnergyKwh = sum(quantity * unitWatts * nighttimeHours / 1000)
dailyEnergyKwh = daytimeEnergyKwh + nighttimeEnergyKwh
```

The existing highest-single-appliance surge scenario remains unchanged.

## 4. Inverter sizing

### 4.1 Continuous real power

**Proposed formula**

```text
minimumContinuousRealPowerW =
  simultaneousRealPowerW / inverterOutputDeratingFactor
```

The derating factor must come from an approved inverter specification or an explicitly approved assumption.

### 4.2 Apparent power

**Proposed formula**

```text
simultaneousApparentPowerVA =
  sum(realPowerW / appliancePowerFactor)

minimumContinuousApparentPowerVA =
  simultaneousApparentPowerVA / inverterOutputDeratingFactor
```

This is an approximation. It does not model phase angle or harmonic interaction.

### 4.3 Power factor

An inverter's rated power factor is not interchangeable with an appliance power factor.

The methodology must distinguish:

- Appliance power factor
- Inverter rated power factor
- Inverter output derating
- Inverter efficiency

### 4.4 Starting surge

**Proposed formula**

```text
requiredSurgePowerW =
  max(
    otherActivePowerW
    + ratedPowerW * startingMultiplier
  )
```

The existing Phase 1 scenario remains the baseline. Advanced production logic must additionally verify the surge duration.

### 4.5 Surge duration

The selected inverter must satisfy:

```text
requiredSurgePowerW <= inverterPeakPowerW
requiredSurgeDurationSeconds <= inverterPeakDurationSeconds
```

The comparison is only valid when both values come from the same manufacturer specification and operating condition.

### 4.6 Inverter efficiency

Inverter efficiency must be applied only at the approved system boundary.

It must not be applied twice to battery or PV energy.

### 4.7 Voltage and derating constraints

The selected inverter must satisfy:

- DC input voltage range
- Nominal battery voltage
- Ambient-temperature derating
- Any documented output-power derating
- AC output voltage/frequency compatibility
- Continuous and peak power ratings

No derating value is approved from current repository data.

### 4.8 Standard rating selection

The proposed engine must select a standard catalogued inverter rating, not return an arbitrary wattage.

The selected record must satisfy both:

```text
selectedInverterContinuousRealPowerW >= minimumContinuousRealPowerW
selectedInverterApparentPowerVA >= minimumContinuousApparentPowerVA
```

The selected inverter must also satisfy the surge scenario.

## 5. Battery sizing

### 5.1 Required backup energy

**Proposed formula**

```text
requiredBackupEnergyKwh =
  sum(AC load energy during approved backup period)
```

The selected backup period must be explicit. A full-night backup is only one possible scenario.

### 5.2 Nominal battery capacity

**Proposed formula**

```text
nominalBatteryCapacityKwh =
  requiredBackupEnergyKwh
  / (inverterEfficiency * depthOfDischarge * dischargeEfficiency)
```

The battery round-trip efficiency must not be applied in addition to discharge efficiency unless the approved boundary requires both.

### 5.3 Usable energy

**Proposed formula**

```text
usableBatteryCapacityKwh =
  nominalBatteryCapacityKwh * depthOfDischarge
```

Manufacturer restrictions may reduce usable energy further.

### 5.4 Ah conversion

**Proposed formula**

```text
nominalBatteryCapacityAh =
  nominalBatteryCapacityKwh * 1000 / nominalBatteryVoltageV
```

### 5.5 Backup duration

**Proposed formula**

```text
backupDurationHours =
  usableBatteryCapacityKwh
  * dischargeEfficiency
  * inverterEfficiency
  / averageAcLoadKw
```

This is a simplified constant-load estimate. A time-based load profile is required for a more accurate result.

### 5.6 Discharge current

**Proposed formula**

```text
maximumContinuousDischargePowerW =
  nominalBatteryVoltageV * maximumContinuousDischargeCurrentA
```

The battery bank must satisfy:

```text
maximumContinuousDischargePowerW >= inverterDcPowerRequirementW
```

The selected battery record must also satisfy:

- Continuous current limit
- Peak current limit
- Peak duration
- Charge current limit
- BMS operating limits
- Manufacturer voltage range

### 5.7 Battery bank topology

The proposed architecture must support:

- Number of battery modules
- Series modules
- Parallel strings
- Nominal bank voltage
- Nominal bank capacity
- Maximum bank current
- Manufacturer topology restrictions

No topology is approved from current data.

## 6. Solar PV sizing

### 6.1 Required PV energy

**Proposed formula**

```text
requiredPvEnergyKwh =
  daytimeEnergyKwh
  + nighttimeEnergyKwh / batteryRoundTripEfficiency
```

This formula is only valid when the selected battery round-trip efficiency represents the complete battery charging/storage/discharging path.

### 6.2 Location yield method

**Proposed formula**

```text
requiredPvCapacityKwp =
  requiredPvEnergyKwh / dailyYieldKwhPerKwp
```

The daily yield must include a documented output boundary and source dataset version.

### 6.3 PSH fallback

**Proposed formula**

```text
dailyYieldKwhPerKwp =
  peakSunHours * performanceRatio

requiredPvCapacityKwp =
  requiredPvEnergyKwh / dailyYieldKwhPerKwp
```

The performance ratio must include only losses not already included in the selected yield.

### 6.4 Panel count

**Proposed formula**

```text
panelCount =
  ceil(requiredPvCapacityKwp * 1000 / panelRatedWattageW)
```

The selected panel count must then be checked for:

- MPPT voltage range
- MPPT current limit
- Maximum PV input power
- Maximum system voltage
- String series count
- Parallel string count
- Temperature-adjusted Voc
- Temperature-adjusted Vmp
- Controller operating limits

### 6.5 Expected daily generation

**Proposed formula**

```text
expectedDailyGenerationKwh =
  installedPvCapacityKwp * dailyYieldKwhPerKwp
```

This is a design estimate, not a guarantee.

### 6.6 Seasonal variation

The proposed production result must include a seasonal or monthly scenario when source data permits.

The minimum initial result must state that one daily yield is a design-day estimate and may not represent the lowest production month.

## 7. System compatibility

### 7.1 Inverter and battery voltage

The selected battery nominal voltage must be within the inverter's supported battery voltage set or range.

### 7.2 Battery discharge limitation

The battery bank's continuous discharge power and current must satisfy the inverter DC requirement.

### 7.3 PV voltage and current

The proposed array must satisfy:

```text
minimumArrayVoltage >= controllerMinimumOperatingVoltage
maximumArrayVoltage <= controllerMaximumInputVoltage
maximumArrayCurrent <= controllerMaximumInputCurrent
maximumArrayPower <= controllerMaximumPvInputPower
```

Temperature-adjusted Voc and Vmp must be used when available.

### 7.4 Series and parallel configuration

The design must verify:

- Module count per series string
- Number of parallel strings
- Maximum MPPT voltage
- Maximum MPPT current
- Maximum input power
- Controller channel limits
- Manufacturer configuration restrictions

### 7.5 Controller operating limits

The proposed controller must be compatible with:

- Nominal battery voltage
- PV voltage range
- PV current range
- PV input power
- Charge current
- Temperature limits

No controller record is currently approved.

## 8. Result schema

An advanced result must contain:

- `methodologyVersion`
- `status`
- Inputs
- Unit-explicit intermediate values
- Selected component IDs
- Calculated requirements
- Selected ratings
- Compatibility checks
- Assumptions
- Warnings
- Source traceability
- Missing-data indicators
- Calculation timestamp

The result must distinguish a requirement from a selected component.

## 9. Missing-data behavior

The system must return a structured unavailable result rather than inventing:

- Inverter ratings
- Battery ratings
- Panel ratings
- Solar yield
- Loss factors
- Derating factors
- Surge duration
- Controller limits

No default engineering value may silently replace missing data.

## 10. Proposed assumptions requiring approval

- Approved inverter output derating
- Approved inverter efficiency
- Approved inverter rated power factor
- Approved surge duration
- Approved battery DoD
- Approved battery discharge efficiency
- Approved battery round-trip efficiency
- Approved PV loss boundary
- Approved solar-resource source and dataset
- Approved seasonal handling
- Approved array/controller topology rules

## 11. Explicitly unresolved decisions

- Whether a full-night backup scenario is the default.
- Whether to use PVGIS 5.3 or a later approved PVGIS dataset.
- Whether PVGIS AC output is used directly or converted from another boundary.
- Whether Global Solar Atlas is a fallback or only a secondary source.
- Whether NASA POWER is used only for irradiation conversion.
- Whether candidate Victron, Pylontech, and Trina records can become verified.
- Whether string design is included in Task 02 or later.

## 12. Implemented boundary behavior

The implemented engine:

- Uses the existing Phase 1 load and surge functions without modifying them.
- Calculates continuous real power and apparent power requirements.
- Calculates battery-side DC power and current requirements.
- Applies inverter efficiency, battery discharge efficiency, and DoD exactly once in the battery chain.
- Applies battery charging efficiency only in the PV recharge path.
- Uses the solar-resource output boundary to decide whether inverter, PV-side, or wiring factors are already included.
- Returns `UNAVAILABLE` compatibility when selected component specifications are missing or provisional.
- Persists inputs, assumptions, result, methodology version, catalogue version, and source reference.
- Does not select or present a component from the empty catalogue.

The implementation does not claim a verified manufacturer recommendation.
