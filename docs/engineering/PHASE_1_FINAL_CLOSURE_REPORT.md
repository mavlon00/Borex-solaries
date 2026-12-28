# Borex Solaris - Phase 1 Final Closure Report

**Closure date:** 2026-12-24  
**Status:** Phase 1 foundation closed; advanced recommendations and Phase 2 features remain deferred  
**Methodology version:** `1.0.0`

## 1. Completed Phase 1 functionality

### Application foundation

- React, TypeScript, Vite, and Lucide React application structure is stable.
- Strict TypeScript compilation is enabled.
- The Borex visual identity, dashboard, navigation, and responsive layout remain preserved.
- Browser-local appliance and project persistence remain available.

### Free calculator

The current application supports:

- Multiple appliance entries.
- Appliance selection from a provisional preset catalogue.
- Appliance category storage and editable category selection.
- Custom appliance name and wattage entry.
- Quantity editing.
- Wattage editing.
- Separate daytime and nighttime hours.
- A period convenience control that retains the separate schedule model.
- Appliance deletion.
- Live connected-load calculation.
- Live daily, daytime, and nighttime energy calculation.
- Estimated simultaneous-load calculation.
- Starting/surge estimate.
- Local project estimate saving and project search.

Category support was added during closure as a small local data/UI correction. It does not introduce a new engineering feature or recommendation.

### Calculation foundation

The independent calculation engine is in [src/engine/](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/):

- Load and energy calculation.
- Separate day/night energy.
- Scenario and demand-factor support.
- Apparent-power and surge functions.
- Parameterized inverter requirements.
- Parameterized battery requirements.
- Parameterized PV/panel calculations.
- Centralized input validation.
- Methodology version `1.0.0`.

No production recommendation uses unapproved component defaults.

### Engineering configuration foundation

The [src/config/](/home/mavlon/Downloads/borex-solaris-vscode/src/config/) layer provides:

- Appliance, inverter, battery, panel, solar-resource, and loss-boundary structures.
- Verified, provisional, unverified, and missing status separation.
- Catalogue and compatibility validation.
- Legacy appliance presets marked provisional.
- A provisional Victron 48/5000/70-50 datasheet candidate.
- Empty Pylontech battery and Trinasolar panel catalogues.
- No fabricated Nigerian solar-resource records.

## 2. Engineering limitations

Advanced recommendations remain unavailable because:

- No approved inverter catalogue record set exists.
- No approved battery catalogue record set exists.
- No approved panel catalogue record set exists.
- No approved Nigerian solar-resource values exist.
- The loss-accounting boundary remains unresolved.
- Inverter, battery, and PV specifications have not been approved as a complete compatible system.
- MPPT/string, temperature, short-circuit, and parallel-string validation is incomplete.
- Battery BMS and communication compatibility are incomplete.
- The legacy appliance wattage and surge presets are provisional.

The UI explicitly reports that advanced inverter, battery, and PV sizing are awaiting approved parameters.

## 3. Duplicate and unsupported recommendation audit

- Search of the source found no competing UI-side engineering implementation.
- All load and energy UI totals are calculated through [src/engine/load-calculator.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/engine/load-calculator.ts:1).
- The prior fixed 25% inverter margin, 0.8 battery factor, daily-to-PV margin, and arbitrary panel sizing are not present in the current UI or engine.
- No battery or PV recommendation is generated in the application.
- No unsupported inverter size is displayed as final.
- No final electrical compatibility is claimed.
- Estimates are clearly separate from the advanced sizing pending state.

## 4. Tests and verification results

Final verification results:

- `npm test`: PASS, 26 tests.
- `npx tsc -b --pretty false`: PASS.
- `npm run build`: PASS.
- Vite production bundle generated successfully.

Browser verification:

- The dashboard and Estimate view loaded.
- Multiple navigation states opened without a page error.
- Appliance category controls were visible.
- Preset and custom appliance entry remained available.
- Quantity, wattage, and separate day/night values were editable.
- A clean browser test with two units at 10 W for 3 day/2 night hours produced:
  - 20 W connected load.
  - 0.10 kWh daily energy.
  - 0.06 kWh daytime energy.
  - 0.04 kWh nighttime energy.
- Appliance deletion restored the empty appliance state.
- No browser page runtime errors were observed.

## 5. Production readiness assessment

### Suitable for continued Phase 1 review

- The UI foundation is stable.
- Free local appliance/load calculations are usable.
- The calculation engine is isolated, deterministic, and tested.
- Configuration validation blocks missing engineering categories.
- The build and test baseline is passing.

### Not suitable for production solar recommendations

- Missing approved component specifications.
- Missing approved solar-resource records.
- Missing approved loss-accounting boundary.
- Missing full compatibility validation.
- No backend/account/payment/history/report integration.

Therefore the Phase 1 closure is for a stable Free calculator and engineering foundation, not for installation-ready or production solar recommendations.

## 6. Features intentionally deferred

The following remain Phase 2 or later work:

- User registration and login.
- Account profiles and secure account storage.
- Server-side calculation history.
- Backend APIs and PostgreSQL persistence.
- Authentication and entitlement enforcement.
- Premium subscription and trial management.
- Paystack integration.
- Advanced load analysis UI.
- Approved inverter and battery sizing.
- Panel customization and alternatives.
- MPPT/string/array compatibility.
- Professional PDF and shareable reports.
- AI recommendations.
- Basic installation guidance beyond static reference content.

No deferred feature is partially enabled through a fake or preliminary implementation.

## 7. Phase 2 implementation prerequisites

Before Phase 2 advanced recommendations begin:

1. Obtain engineering approval for the loss-accounting boundary.
2. Approve PVGIS 5.3 or an alternative solar-resource source.
3. Approve source/version/location record requirements.
4. Approve exact inverter models and full datasheets.
5. Approve exact lithium battery models and full datasheets.
6. Approve exact solar panel models and full datasheets.
7. Approve appliance power factors and starting characteristics.
8. Implement complete compatibility validation.
9. Integrate backend persistence and account history.
10. Implement entitlement enforcement before enabling Premium results.
11. Re-run independently calculated engineering tests before UI enablement.

## 8. Freeze status

Phase 1 engineering foundation is frozen for review:

- Existing methodology remains unchanged.
- Existing engine remains in its tested parameterized state.
- No advanced recommendation formula was enabled.
- No provisional component record was marked verified.
- No additional formula, package, UI feature, or Phase 2 implementation was introduced during closure.
