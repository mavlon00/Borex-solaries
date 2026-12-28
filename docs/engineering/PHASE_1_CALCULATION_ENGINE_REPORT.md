# Borex Solaris - Phase 1 Calculation Engine Report

**Date:** 2026-12-24  
**Status:** Calculation foundation implemented for approved, parameterized formulas only  
**Methodology version:** `1.0.0`

## 1. Documentation reviewed

The following documentation was reviewed completely:

- [docs/BOREX_SRS.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_SRS.md:1)
- [docs/CALCULATION_METHODOLOGY.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/CALCULATION_METHODOLOGY.md:1)
- [docs/BOREX_ARCHITECTURE.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_ARCHITECTURE.md:1)
- [docs/PHASE_1_ENGINEERING_AUDIT.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/PHASE_1_ENGINEERING_AUDIT.md:1)
- [docs/PHASE_1_FOUNDATION_REPORT.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/PHASE_1_FOUNDATION_REPORT.md:1)

`docs/TECHNICAL_ARCHITECTURE.md` was not present in the workspace. The available architecture document, `docs/BOREX_ARCHITECTURE.md`, was used as the architecture substitute.

The scope and unresolved assumptions from the audit and foundation report remain controlling:

- Production engineering defaults are null or absent in the methodology.
- Component catalogue specifications are not approved.
- Location-specific solar resource data is not available.
- The SRS's one-duration period model conflicts with the methodology's separate daytime/nighttime model.

## 2. Methodology and formulas implemented

### Implemented with direct approved methodology formulas

- Connected load:
  - `sum(quantity * unitWatts)` in watts.
- Daily energy:
  - `sum(quantity * unitWatts * daytimeHours / 1000)`
  - plus nighttime energy.
- Daytime and nighttime energy:
  - Separate values from separate daytime/nighttime durations.
- Simultaneous load:
  - Explicit scenario inclusion with `1/0` selection.
  - Optional demand factors from `0` to `1`.
- Apparent-power inverter requirement:
  - `realPower / powerFactor`.
- Surge scenario:
  - For each selected appliance, `other selected active power + rated power * startingMultiplier`.
- Inverter minimum continuous power:
  - Real power divided by explicit output derating factor.
  - Apparent power divided by explicit output derating factor.
- Battery nominal capacity:
  - `backupEnergyKwh / (inverterEfficiency * depthOfDischarge * dischargeEfficiency)`.
- Battery usable capacity:
  - `nominalCapacityKwh * depthOfDischarge`.
- Battery Ah conversion:
  - `(nominalKwh * 1000) / nominalVoltageV`.
- Backup duration:
  - `usableCapacityKwh * dischargeEfficiency * inverterEfficiency / averageAcPowerKw`.
- Discharge compatibility:
  - Battery maximum continuous power compared with required inverter DC power.
- PV required energy:
  - `daytimeEnergyKwh + nighttimeEnergyKwh / batteryRoundTripEfficiency`.
- PV capacity:
  - Required PV energy divided by location yield or `peakSunHours * performanceRatio`.
- Panel count:
  - `ceil(requiredKwp * 1000 / panelWattageW)`.
- PV generation:
  - `installedKwp * dailyYieldKwhPerKwp`.

### Not implemented as successful recommendations

The engine does not return approved inverter, battery, or PV recommendations with invented defaults. Advanced UI sizing now explicitly reports that parameters are awaiting approval.

The following remain unresolved and are not fabricated:

- Approved inverter equipment ratings and supported kVA/kW capacity options.
- Approved inverter surge-duration specifications.
- Approved inverter efficiency and output derating defaults.
- Approved battery DoD, discharge efficiency, and BMS specifications.
- Approved location yield or regional fallback PSH/PR values.
- Approved battery/inverter communication compatibility parameters.
- Approved PV MPPT and array electrical compatibility specifications.

## 3. Formula-to-code mapping

| Calculation | Source module |
|---|---|
| Types and methodology version | [src/engine/types.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/types.ts:1) |
| Input and efficiency validation | [src/engine/validation.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/validation.ts:1) |
| Connected, simultaneous, and energy calculations | [src/engine/load-calculator.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/load-calculator.ts:1) |
| Inverter real/apparent/surge requirements | [src/engine/inverter-calculator.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/inverter-calculator.ts:1) |
| Battery capacity and discharge compatibility | [src/engine/battery-calculator.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/battery-calculator.ts:1) |
| PV capacity, panel count, and generation | [src/engine/solar-calculator.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/solar-calculator.ts:1) |
| Public engine exports | [src/engine/index.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/index.ts:1) |
| Unit tests | [src/engine/engine.test.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/engine.test.ts:1) |

## 4. Units and assumptions

The implementation uses:

- Watts for rated, connected, simultaneous, surge, and inverter real power.
- Volt-amperes for inverter apparent power.
- kWh for energy.
- kWp for installed PV capacity.
- Ah and V for battery nominal capacity/configuration.
- Hours for operating and backup duration.
- Explicit demand factors and efficiencies in decimal form.

No engineering safety factor or default efficiency was added.

The simultaneous-load implementation is explicit:

- `includedInScenario: true` means included.
- `includedInScenario: false` means excluded.
- `demandFactor` is used only when supplied and no inclusion profile is present.
- The UI marks appliances as critical or occasional and uses critical appliances as the selected operating scenario.

## 5. Input validation rules

The engine rejects or reports:

- Blank appliance names.
- Zero or negative watts.
- Zero or non-integer quantities.
- Negative or over-24-hour usage.
- Combined day and night usage over 24 hours.
- No daytime or nighttime usage.
- Power factor outside `(0, 1]`.
- Starting multiplier below `1`.
- Demand factor outside `[0, 1]`.
- Invalid inverter efficiency or derating values.
- Missing PF where apparent power is required.
- Invalid backup energy or average AC power.
- Invalid battery voltage or continuous discharge current.
- Invalid PV panel wattage.
- Missing or invalid solar yield/PSH/performance ratio.
- Invalid battery round-trip efficiency.

## 6. Day/night modelling decisions

The engine input model now requires:

- `daytimeHours`
- `nighttimeHours`

This replaces the legacy single-duration interpretation for calculation inputs.

The UI retains its period button as a convenience control but also provides separate DAY HRS and NIGHT HRS fields. The period button does not distribute "Both" hours automatically:

- Day: daytime hours retained, nighttime set to zero.
- Night: nighttime hours retained, daytime set to zero.
- Both: the existing separate values are retained; no automatic 50/50 split is introduced.

Legacy localStorage records are normalized into separate values. Legacy `Both` records receive zero daytime/nighttime fields unless explicit values are already present, avoiding an invented schedule and avoiding double-counting.

The UI prevents a user from making combined day/night hours exceed 24.

## 7. Test cases and results

Vitest is configured and 17 unit tests pass.

Known-value coverage includes:

- The documented 665 W connected-load example.
- 120 W x 5 hours = 0.6 kWh.
- Combined day/night equality.
- Explicit simultaneous operating scenarios.
- Demand-factor calculation.
- Highest realistic single-appliance surge scenario.
- Inverter real-power and apparent-power requirements.
- Battery nominal, usable, Ah, backup, and discharge-power calculations.
- Battery discharge compatibility.
- Yield-based PV sizing.
- PSH/performance-ratio PV sizing.
- Panel-count rounding.
- Invalid quantity, usage, and power-factor rejection.
- Methodology version preservation.

The independent test suite result is: **17 tests passed**.

## 8. Files created or modified

### Created

- [src/engine/types.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/types.ts:1)
- [src/engine/validation.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/validation.ts:1)
- [src/engine/load-calculator.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/load-calculator.ts:1)
- [src/engine/inverter-calculator.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/inverter-calculator.ts:1)
- [src/engine/battery-calculator.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/battery-calculator.ts:1)
- [src/engine/solar-calculator.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/solar-calculator.ts:1)
- [src/engine/index.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/index.ts:1)
- [src/engine/engine.test.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/engine.test.ts:1)
- [docs/PHASE_1_CALCULATION_ENGINE_REPORT.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/PHASE_1_CALCULATION_ENGINE_REPORT.md:1)

### Modified

- [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:1)
  - Removed legacy inline sizing formulas.
  - Integrated the load and energy engine.
  - Added separate day/night schedule fields.
  - Preserved the existing dashboard, navigation, and visual components.
  - Added an explicit pending-parameters state instead of displaying arbitrary inverter/battery/PV values.
- [src/styles.css](/home/mavlon/Downloads/borex-solaris-vscode/src/styles.css:1)
  - Added the extra desktop day/night appliance columns.
- [package.json](/home/mavlon/Downloads/borex-solaris-vscode/package.json:6)
  - Added the `test` script and Vitest development dependency.

No feature, authentication, payment, AI, database, or Phase 2 implementation was added.

## 9. Build results

Final verification results:

- `npm test`: **PASS**, 17 tests.
- `npx tsc -b --pretty false`: **PASS**.
- `npm run build`: **PASS**.
- Vite transformed 1,586 modules and generated the production bundle successfully.
- Browser smoke test: dashboard and Estimate view loaded; separate day/night fields were visible; a TV preset updated the load summary without page errors.

## 10. Known limitations

- Advanced sizing functions are parameterized but are not wired to a verified component catalogue or global parameter configuration.
- The engine has no MPPT/string/array compatibility implementation.
- The engine has no equipment standard-rating selection.
- The engine has no manufacturer surge-duration verification.
- The engine has no battery/inverter communication-compatibility validation.
- Legacy preset wattages and surge factors remain catalogue/UI values and are not treated as approved manufacturer data.
- The UI's critical/occasional toggle is an explicit simple operating scenario, not a measured demand-profile implementation.
- The legacy project model no longer stores battery and inverter summary fields, as those values are not approved engineering results.

## 11. Unresolved engineering decisions

The following require engineering review and approval before advanced UI recommendations are enabled:

1. Confirm that `docs/BOREX_ARCHITECTURE.md` is the intended substitute for the missing `docs/TECHNICAL_ARCHITECTURE.md`.
2. Approve separate `daytimeHours` and `nighttimeHours` as the authoritative schedule model.
3. Approve catalogue wattages, power factors, and starting multipliers.
4. Approve inverter efficiency, output derating, kVA/kW rating selection, and surge-duration specifications.
5. Approve battery DoD, discharge efficiency, nominal voltage, BMS discharge current, and inverter voltage compatibility.
6. Approve location-specific solar yield data or a documented regional fallback PSH/PR with source and warning requirements.
7. Approve a performance-ratio boundary that avoids double-counting inverter and battery losses.
8. Approve supported solar panel wattages and MPPT/array compatibility constraints.
9. Approve the methodology result and warning structure for historical calculations.
