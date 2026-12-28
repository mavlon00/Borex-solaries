# Borex Solaris - Phase 1 Engineering Configuration Report

**Date:** 2026-12-24  
**Status:** Configuration structures prepared; production component specifications are not yet verified  
**Methodology version:** `1.0.0`

## 1. Documentation reviewed

- [docs/CALCULATION_METHODOLOGY.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/CALCULATION_METHODOLOGY.md:1)
- [docs/BOREX_SRS.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_SRS.md:1)
- [docs/BOREX_ARCHITECTURE.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_ARCHITECTURE.md:1)
- [docs/PHASE_1_CALCULATION_ENGINE_REPORT.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/PHASE_1_CALCULATION_ENGINE_REPORT.md:1)

The result of this review is that the methodology defines the calculation sequence but intentionally leaves production defaults null or missing. No component catalogue or Nigerian solar-resource dataset is currently approved.

## 2. Missing parameters and conflicting assumptions

Confirmed unresolved:

- Inverter efficiency and output derating.
- Inverter kW/kVA ratings and product-specific power factor.
- Surge power and surge-duration ratings.
- Inverter DC input voltage and MPPT limits.
- Battery depth of discharge and discharge efficiency.
- Battery continuous/peak discharge current and BMS limits.
- Battery/inverter compatibility.
- Panel Voc, Vmp, Isc, Imp, and temperature coefficients.
- Location-specific Nigerian solar yield or a documented fallback.
- A consistent loss-accounting boundary across battery, inverter, wiring, shading, and soiling losses.
- The relationship between the legacy single-duration UI period and separate day/night durations.

The methodology is more detailed than the SRS for appliance usage: the SRS describes one daily duration and a period selection, while the methodology requires separate `daytimeHours` and `nighttimeHours`. The separate model remains the current implementation decision.

## 3. Appliance catalogue

Appliance catalogue structures are in [src/config/types.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/config/types.ts:1) and [src/config/catalogues.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/config/catalogues.ts:1).

Each appliance record contains:

- ID.
- Name.
- Category.
- Default wattage.
- Wattage-editable flag.
- Optional power factor.
- Optional starting multiplier.
- Confidence status.
- Source reference and limitations.

The existing 12 UI presets are retained as editable presets, but their status is `provisional`. Their source is the legacy Borex UI, not a manufacturer or approved engineering source. Starting multipliers for these legacy presets are retained only from existing UI values and are not presented as verified manufacturer characteristics.

The UI is wired to the catalogue rather than a duplicate preset array in [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:10).

Power-factor values are absent from every provisional appliance record because no approved source was supplied.

## 4. Inverter catalogue

[src/config/types.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/config/types.ts:1) defines inverter fields for:

- Manufacturer and model.
- Continuous real-power rating in kW.
- Apparent-power rating in kVA.
- Rated power factor.
- Surge power and duration.
- Efficiency.
- DC input voltage.
- MPPT voltage range and current limit.
- Supported battery voltages.
- Confidence status and source reference.

The inverter catalogue array is intentionally empty. No product model or specification was invented.

The configuration validator rejects an inverter record with missing product identification, ratings, surge data, efficiency, DC voltage, MPPT range, battery voltage support, or verified source.

## 5. Lithium battery catalogue

The battery data structure defines:

- Manufacturer and model.
- Nominal voltage.
- Nominal kWh capacity.
- Depth of discharge.
- Continuous and peak discharge current.
- Peak discharge duration.
- Charge-current limit.
- BMS characteristics.
- Supported inverter IDs.
- Confidence status and source reference.

The battery catalogue array is intentionally empty.

The validator rejects missing identity, nominal voltage/capacity, DoD, continuous discharge current, or supported-inverter information.

## 6. Solar panel catalogue

The panel data structure defines:

- Manufacturer and model.
- Rated wattage.
- Voc.
- Vmp.
- Isc.
- Imp.
- Temperature coefficient for Voc.
- Temperature coefficient for power.
- Confidence status and source reference.

The panel catalogue array is intentionally empty.

No 550 W, 620 W, or 650 W panel record is presented as an approved electrical specification.

## 7. Nigerian solar-resource configuration

No Nigerian regional value is stored in code.

Authoritative sources identified for later approved data ingestion are:

- [Global Solar Atlas](https://globalsolaratlas.info/)
- [EU Joint Research Centre PVGIS](https://re.jrc.ec.europa.eu/pvg_tools/)
- [NASA POWER](https://power.larc.nasa.gov/)

The configuration also requires, before use:

- Location or coordinates.
- Geographic coverage.
- Source dataset name and version.
- Retrieval/update date.
- Solar-yield unit and boundary.
- System losses included in the source yield.
- System losses that must be applied separately.
- Limitations and uncertainty.

Recommended update strategy:

1. Obtain a location-specific approved record or approved regional fallback.
2. Store the dataset version and source metadata.
3. Select the applicable yield boundary.
4. Validate that losses are not already included.
5. Record warnings and limitations with the result.
6. Refresh records on a documented schedule, at least when the source publishes a new dataset or methodology.

`fallback` is explicitly `null`. It must not silently become a universal Nigerian PSH value.

## 8. Loss-accounting review

The current PV formula is:

\[
E_{\text{PV required}}
=E_{\text{day}}
+\frac{E_{\text{night}}}{\eta_{\text{battery,RT}}}
\]

This formula is structurally consistent with the methodology, but the battery round-trip efficiency remains unresolved.

Losses must be defined at a documented system boundary. The configuration structure now tracks:

- Inverter efficiency.
- Battery charging efficiency.
- Battery discharge efficiency.
- Battery round-trip efficiency.
- Wiring loss ratio.
- Shading loss ratio.
- Soiling loss ratio.
- Temperature loss ratio.
- System boundary.

The PV method must use one consistent boundary:

- If PV yield is the AC boundary, include or specify conversion losses consistently.
- If PV yield is a panel/DC or array boundary, apply inverter/battery/wiring losses explicitly.
- Do not apply a performance ratio to a yield dataset that already includes the same losses.
- Do not apply both inverter efficiency and battery round-trip efficiency twice.

The unresolved engineering decision is the exact approved boundary and source-loss composition. The current loss configuration therefore has `systemBoundary: null`, `status: unverified`, and source `null`.

## 9. Configuration architecture

The [src/config/](/home/mavlon/Downloads/borex-solaris-vscode/src/config/) structure separates:

- `verified`: catalogue arrays and approved solar records.
- `provisional`: legacy appliance presets.
- `userAdjustable`: appliance wattage override.
- `missing`: inverter, battery, panel, solar-resource, and loss-boundary requirements.

The central [engineeringConfiguration](/home/mavlon/Downloads/borex-solaris-vscode/src/config/catalogues.ts:66) contains:

- Methodology version `1.0.0`.
- No verified component records.
- No verified solar records.
- Legacy appliance presets as provisional.
- Editable appliance wattage.
- Explicit missing-data flags.

The calculation engine remains parameterized. It does not query a catalogue automatically and has no fallback that silently substitutes missing equipment or solar values.

## 10. Validation and compatibility

Implemented configuration validation covers:

- Appliance name, category, wattage, PF, and starting multiplier.
- Inverter identity and complete major electrical ratings.
- Battery identity and major capacity/discharge specifications.
- Panel identity and PV electrical ratings.
- Inverter/battery voltage compatibility.
- Inverter/battery continuous-discharge power compatibility.
- Panel Voc/MPPT range compatibility at a one-panel preliminary boundary.
- Missing solar-resource records.
- Unresolved loss-accounting boundary.
- Invalid efficiency ranges.

String and temperature-adjusted array design remain deliberately incomplete. The validator must not present a full array configuration as valid until manufacturer and MPPT string constraints are supplied.

## 11. Tests

Vitest is configured and total test count is **25**: 17 engine tests and 8 configuration tests.

Configuration test coverage includes:

- Legacy appliance presets are present, editable, and provisional.
- Missing inverter specifications are rejected.
- Missing battery specifications are rejected.
- Missing panel specifications are rejected.
- Nigerian solar-resource configuration rejects missing records.
- Loss-accounting configuration rejects an unresolved boundary.
- Incompatible battery voltage/discharge power is rejected.
- Panel Voc outside a one-panel MPPT range is rejected.

No manufactured engineering result is used as an expected configuration result.

## 12. Files created or modified

### Created

- [src/config/types.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/config/types.ts:1)
- [src/config/catalogues.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/config/catalogues.ts:1)
- [src/config/validation.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/config/validation.ts:1)
- [src/config/index.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/config/index.ts:1)
- [src/config/configuration.test.ts](/home/mavlon/Downloads/borex-solaris-vscode/src/config/configuration.test.ts:1)
- [docs/PHASE_1_ENGINEERING_CONFIGURATION_REPORT.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/PHASE_1_ENGINEERING_CONFIGURATION_REPORT.md:1)

### Modified

- [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:10)
  - Preset appliance names, wattages, and legacy surge values now come from the provisional appliance catalogue.
  - No UI layout or navigation was redesigned.

No other UI, feature, authentication, payment, AI, database, or Phase 2 code was added.

## 13. Verification results

- `npm test`: **PASS**, 25 tests.
- `npx tsc -b --pretty false`: **PASS**.
- `npm run build`: **PASS**.
- Vite generated the production bundle successfully.

## 14. Remaining limitations

- No verified inverter record exists.
- No verified lithium battery record exists.
- No verified panel record exists.
- No appliance power factors are verified.
- No Nigerian solar-resource value exists.
- No approved loss-accounting boundary exists.
- Full MPPT string, temperature, short-circuit, and parallel-string validation is not implemented.
- Full battery charge-limit, BMS, and inverter communication validation is not implemented.
- Full panel temperature coefficient validation is not implemented.
- No product data should be shown as verified until datasheets and engineering review are complete.

## 15. Unresolved engineering decisions

Engineering approval is required for:

1. Whether legacy appliance wattage and surge values may remain at all as provisional UI defaults.
2. Approved appliance power factors and starting characteristics.
3. Approved inverter catalogue records and standard recommended capacities.
4. Approved lithium battery catalogue records and charge/discharge limits.
5. Approved panel catalogue records and array-configuration constraints.
6. Approved Nigerian solar-resource source and update process.
7. Approved fallback record and explicit fallback warning.
8. Approved loss boundaries and formulas.
9. Exact dataset version and geographic coverage for any location record.
