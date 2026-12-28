# Borex Solaris - Phase 1 Engineering Approval Report

**Date:** 2026-12-24  
**Status:** Research and decision-preparation report; not an engineering approval  
**Methodology version:** `1.0.0`

## 1. Documentation reviewed

- [docs/CALCULATION_METHODOLOGY.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/CALCULATION_METHODOLOGY.md:1)
- [docs/BOREX_SRS.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_SRS.md:1)
- [docs/BOREX_ARCHITECTURE.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_ARCHITECTURE.md:1)
- [docs/PHASE_1_CALCULATION_ENGINE_REPORT.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/PHASE_1_CALCULATION_ENGINE_REPORT.md:1)
- [docs/PHASE_1_ENGINEERING_CONFIGURATION_REPORT.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/PHASE_1_ENGINEERING_CONFIGURATION_REPORT.md:1)

The reviewed methodology remains in draft status. It intentionally contains null engineering defaults and does not authorize the system to invent inverter, battery, panel, solar-resource, or loss values.

## 2. Solar-resource source comparison

### 2.1 Global Solar Atlas

Source:

- World Bank/ESMAP Global Solar Atlas: <https://globalsolaratlas.info/>
- About page: <https://globalsolaratlas.info/about>

Key facts:

- Operates as a global web map and downloadable/map/API service for solar resource and simplified PV potential.
- The service is based on Solargis data and supports location-specific resource summaries and PV electricity output calculations.
- It provides irradiation/resource data and modelled PV electricity output; the exact output boundary must be selected and documented for each record.
- Coverage is global, subject to data availability and geographic/model limitations.
- Resolution and dataset period/revision must be captured from the selected API response or downloaded dataset rather than inferred.
- Access includes an interactive interface and public API base: `https://api.globalsolaratlas.info/`.
- The service should not be represented as a measurement network. Site-specific shade and roof information are not known by the default resource model.
- The exact losses already included by any selected PV-output result must be verified from the Atlas/API metadata and exported configuration.

Status: suitable primary candidate, but no location record or yield value was inserted.

### 2.2 JRC PVGIS

Sources:

- PVGIS overview: <https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis_en>
- PVGIS 5 tool: <https://re.jrc.ec.europa.eu/pvg_tools/en/tools.html>
- API documentation: <https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-5/api-non-interactive-service_en>

Key facts:

- PVGIS provides location-specific solar irradiation and modelled PV electricity output.
- PVGIS 5.3 is documented as the current production version in the reviewed JRC page.
- PVGIS 5.3 use a 2005-2023 underlying dataset in the page information reviewed.
- JRC also documents PVGIS 6 as a beta with underlying satellite/reanalysis data covering 2014-2025.
- Geographic coverage includes Europe and many global locations, but exact coverage must be checked by latitude/longitude.
- PVGIS supports API-based automated access and offers typical-meteorological-year and timeseries-style outputs depending on endpoint.
- System configuration can include tilt, azimuth, module technology, losses, and system capacity.
- The `loss` input represents PV-system losses and must be treated as an explicit data-selection parameter.
- The service may produce AC grid output under the selected configuration. This boundary must be recorded before applying any separate inverter or battery loss in Borex.
- JRC reported scheduled PVGIS service interruption from 23 December 2026 through 3 January 2027 inclusive.

Status: strongest candidate for transparent location and API-based yield retrieval, but no live record was stored.

### 2.3 NASA POWER

Sources:

- NASA POWER API: <https://power.larc.nasa.gov/>
- API documentation: <https://power.larc.nasa.gov/docs/services/api/>

Key facts:

- NASA POWER supplies global meteorological and solar resource analysis-ready data through temporal/application/system REST APIs.
- It provides community solar and meteorological parameters rather than a complete, preconfigured PV module recommendation.
- Temporal resolution includes sub-daily/hourly, daily, and climatology-style services where available.
- API output can include missing values as `-999`.
- Geographic coverage is global, but spatial resolution and data period differ by parameter and data source.
- NASA POWER may require conversion from irradiation to PV output and must not be confused with PV electricity yield.
- System losses, orientation, temperature, module technology, inverter efficiency, wiring, shading, and soiling are not automatically one approved Borex configuration.

Status: useful scientific fallback and irradiation source, but it is not the preferred direct PV-yield source unless a defined conversion and loss model is approved.

## 3. Recommended solar-resource strategy

Recommended primary source:

- JRC PVGIS, but only after the service interruption period and exact PVGIS 5.3/6 selection are approved.

Recommended fallback:

- Global Solar Atlas for location-level PV output/resource summary.
- NASA POWER only for documented irradiation data and a separately approved irradiation-to-PV conversion model.

The fallback must display lower precision and must not use an invented Nigerian-wide PSH value.

Data required for every stored record:

- Latitude/longitude or named location coverage.
- Source and source URL.
- Dataset/version.
- Data period or update date.
- Parameter type.
- Unit.
- System capacity and output boundary.
- Tilt/azimuth or orientation assumptions.
- Module technology where applicable.
- Losses already included.
- Separate losses to apply downstream.
- API/refresh method.
- Limitations and uncertainty.

Until a record is populated and validated, Borex must return "data unavailable" rather than a recommendation.

## 4. Candidate inverter specifications and sources

Only one candidate could be verified from an official manufacturer datasheet in the reviewed sources.

### Candidate: Victron MultiPlus-II 48/5000/70-50

Official source:

- Product page: <https://www.victronenergy.com/inverters-chargers/multiplus-ii>
- Official datasheet: <https://www.victronenergy.com/upload/documents/Datasheet-MultiPlus-II-inverter-charger-EN-.pdf>
- Document: `Datasheet-MultiPlus-II-inverter-charger-EN-.pdf`
- Revision/date: not visible in the extracted file; pending exact document metadata review.

Verified by official datasheet text:

- Model family: 48/5000/70-50.
- DC input range: 38-66 V.
- AC output voltage: 230 VAC ±2%.
- AC output frequency: 50 Hz ±0.1%.
- Apparent output rating: 5000 VA.
- Continuous output: 4000 W at 25°C.
- Peak power: 9000 W.
- Maximum inverter efficiency: 95%.
- Maximum battery charge current: 70 A.
- Output is a 230 V single system for the selected datasheet/regional variant.

Not verified or not applicable from this datasheet:

- Exact rated output power factor used for a kW/kVA conversion assumption.
- Surge duration for the 9000 W peak value.
- MPPT voltage range.
- Maximum PV input current.
- Maximum PV input power.
- Datasheet-specific supported battery compatibility list.
- Applicable 40°C/65°C derating and exact duration.
- Document revision date.

The MultiPlus-II datasheet indicates compatibility with external PV charge controllers or grid-tie inverters. It is an inverter/charger, not proof that a PV MPPT is built into this candidate. Therefore the MPPT fields remain missing.

Verification status: manufacturer-datasheet candidate, but not approved for production until field-by-field engineering review and exact document revision are recorded.

## 5. Candidate lithium battery specifications and sources

### Candidate: Pylontech US5000

Official product source:

- Pylontech US5000 product page:
  <https://www.pylontech.us/product/US5000>
- Pylontech English product index:
  <https://en.pylontech.com.cn/product/US5000>

Document revision/date:

- Not verified in this task. No datasheet URL was conclusively verified and extracted.

Fields not inserted:

- Nominal voltage.
- Nominal capacity.
- Manufacturer-recommended DoD.
- Continuous discharge current.
- Peak discharge current and duration.
- Charge-current limit.
- BMS characteristics.
- Supported inverter compatibility.
- Exact regional datasheet revision.

Verification status: candidate only. No Pylontech datasheet fields should be added to the catalogue until an exact official document is obtained and extracted.

### Candidate: Victron lithium battery family

Official download resources:

- Victron batteries: <https://www.victronenergy.com/batteries>
- Victron datasheet/download area:
  <https://www.victronenergy.com/support-and-downloads/datasheets>

No exact Victron lithium model datasheet was conclusively verified and extracted in this task. No nominal voltage, capacity, DoD, current limits, BMS, or inverter compatibility was inserted.

## 6. Candidate solar panel specifications and sources

No exact panel model was verified in this task.

Candidate manufacturer source:

- Trinasolar PV-module category:
  <https://www.trinasolar.com/us/pv-module>
- Trinasolar downloads:
  <https://www.trinasolar.com/us/download/>

A candidate panel must be selected only after the exact model and datasheet revision are identified. The following fields must remain missing until then:

- Rated wattage.
- Voc.
- Vmp.
- Isc.
- Imp.
- Temperature coefficient of Voc.
- Temperature coefficient of power.
- Maximum system voltage.
- Fire and mechanical certification as required by the design.

Verification status: product family/source identified only; no electrical specification record is approved.

## 7. Loss-accounting methodology

The existing methodology formula is:

\[
E_{\text{required from PV}}
=E_{\text{day}}
+\frac{E_{\text{night}}}{\eta_{\text{battery,RT}}}
\]

The complete boundaries should be defined separately:

### Appliance boundary

\[
E_{\text{day,AC}}, E_{\text{night,AC}}
\]

These are AC appliance energy values used as the output at the load or inverter boundary.

### Battery charging/discharging boundary

Battery nominal capacity:

\[
E_{\text{battery,nominal}}
=
\frac{E_{\text{AC,backup}}}
{\eta_{\text{inv}}\times DoD\times\eta_{\text{discharge}}}
\]

- `eta_inv` is inverter conversion efficiency.
- `DoD` is allowable depth of discharge.
- `eta_discharge` is applicable battery discharge efficiency.

Usable battery energy:

\[
E_{\text{usable}}=E_{\text{nominal}}\times DoD
\]

Backup duration:

\[
t=
\frac{E_{\text{usable}}\times\eta_{\text{discharge}}\times\eta_{\text{inv}}}
{P_{\text{average AC}}/1000}
\]

### PV boundary

If a PV source provides a DC array-output boundary:

\[
E_{\text{required PV boundary}}
=
\frac{E_{\text{day}}}
{\eta_{\text{wiring}}\eta_{\text{inverter}}\eta_{\text{temperature}}\eta_{\text{shading}}\eta_{\text{soiling}}}
+
\frac{E_{\text{night}}}
{\eta_{\text{battery,RT}}\eta_{\text{wiring}}\eta_{\text{inverter}}\eta_{\text{temperature}}\eta_{\text{shading}}\eta_{\text{soiling}}}
\]

The methodology does not currently approve this expanded formula or these factor names. It remains a recommendation pending engineering review.

If a selected yield is already a final AC-output yield, do not separately apply inverter, wiring, temperature, shading, or soiling factors included by that dataset.

If a PV source provides a fixed performance-ratio yield:

\[
P_{\text{PV}}
=
\frac{E_{\text{required from PV}}}
{H_{\text{PSH}}\times PR}
\]

`PR` must account only for losses not already represented in the PV yield or system boundary.

### Recommended boundary decision

For Borex production:

1. Use a named location record with a stated output boundary.
2. Prefer a yield that is explicitly resolved to AC output at the inverter boundary.
3. Apply battery charging/discharging only to the nighttime energy that is restored by battery storage.
4. Apply inverter efficiency separately in battery sizing if the load and PV yield boundary requires it.
5. Do not apply a `PR` or generic efficiency factor on top of PVGIS/Atlas output if the selected output already includes such losses.
6. Add auxiliary and recharge-window requirements only after a methodology-approved formula is agreed.

This is a recommended boundary, not an approved replacement formula.

## 8. Engineering decision register

| Decision | Existing methodology position | Available evidence | Recommended decision | Remaining uncertainty | Approval status |
|---|---|---|---|---|---|
| Primary solar source | Location-specific resource required; source not fixed | PVGIS, Global Solar Atlas, NASA POWER official sources | JRC PVGIS for location-specific PV yield | PVGIS 5.3 versus 6 beta; exact loss/output boundary | Recommendation only |
| Fallback solar source | Documented regional fallback only | Global Solar Atlas and NASA POWER official sources | Atlas first; NASA POWER for irradiation-only conversion | Dataset period and coverage | Recommendation only |
| Generic Nigerian fallback | No universal value allowed | Existing methodology | No generic PSH fallback | No approval source | Unresolved |
| Inverter candidate | kVA and kW must match; no default allowed | Victron official datasheet for 48/5000/70-50 | Keep candidate candidate-only; do not add catalogue record until full field review | Surge duration, derating, PF, MPPT | Unapproved |
| Battery candidate | Lithium priority; BMS/discharge constraints required | Pylontech and Victron official family sources found | Select no candidate until exact official datasheet extracted | Revision, DoD, current limits, compatibility | Unapproved |
| Panel candidate | Exact wattage and electrical compatibility required | Trinasolar official download category | No exact candidate record until datasheet exists | Exact model, electrical values, temperature coefficients | Unresolved |
| Loss boundary | PV formula exists; boundary not fully approved | JRC, Atlas, NASA source descriptions | Store explicit output boundary and loss inclusion in each record | Which losses are included by each selected source | Unresolved |
| Inverter efficiency | Required in battery formula | Victron candidate 95% datasheet efficiency, but not full model boundary | Use only selected manufacturer data | Component-specific efficiency and load profile | Unresolved |
| Battery efficiency/DoD | Required in battery formula | No approved battery datasheet | No defaults | Exact manufacturer limits | Unresolved |
| PR application | Use PR only where yield unavailable | PVGIS/Atlas output-loss metadata | Never apply PR without loss-boundary verification | Dataset loss contents | Unresolved |
| Appliance catalogue | Editable suggested wattage allowed | Existing legacy presets | Keep legacy values provisional | PF and starting data | Unapproved |

## 9. Verified versus provisional data

### Verified facts

- JRC documents PVGIS 5.3 and PVGIS 6 beta access and maintenance state.
- NASA POWER exposes REST APIs for temporal/application/system analysis-ready data.
- Global Solar Atlas provides location-level solar resource and PV-output tools.
- Victron MultiPlus-II 48/5000/70-50 datasheet identifies 38-66 V DC, 5000 VA, 4000 W continuous at 25°C, 9000 W peak, 95% maximum efficiency, 230 VAC ±2% and 50 Hz ±0.1%.

### Provisional candidates

- Pylontech US5000 candidate for future battery catalogue.
- Victron Smart Lithium family candidate for future battery catalogue.
- Trinasolar family/download area candidate for future panel catalogue.
- Legacy appliance wattages and starting multipliers.

### Unverified or missing

- All battery electrical limits and DoD not extracted.
- All panel electrical values.
- Surge durations.
- Battery/inverter compatibility.
- MPPT limits.
- Nigerian location records.
- Loss boundary and system loss values.
- Dataset periods and exact revisions.

## 10. Remaining unresolved decisions

1. Confirm PVGIS as primary or change to Global Solar Atlas.
2. Confirm PVGIS 5.3 versus PVGIS 6 beta for the first release.
3. Approve exact solar record fields, units, and output boundary.
4. Approve one or more inverter models and exact datasheet revisions.
5. Approve one or more lithium battery models and exact datasheet revisions.
6. Approve one or more solar panel models and exact datasheet revisions.
7. Approve inverter efficiency and derating by operating condition.
8. Approve surge duration requirements and realistic startup scenarios.
9. Approve battery DoD, discharge efficiency, charge limits, and BMS constraints.
10. Approve a consistent formula boundary for PV, inverter, battery, wiring, temperature, shading, and soiling losses.
11. Decide whether auxiliary/recharge-window demand is included in PV sizing.
12. Approve monthly/annual generation derivation from selected resource output.

## 11. Recommended next implementation milestone

Before enabling advanced recommendations:

1. Obtain engineering approval for the PVGIS/Atlas source and output boundary.
2. Select and verify exact inverter, battery, and panel datasheets.
3. Add only complete, source-attributed records to configuration; leave missing fields absent.
4. Approve a loss-accounting formula and add tests for no double-counting.
5. Add compatibility validation for inverter/battery and panel/string/MPPT constraints.
6. Add explicit result warnings for preliminary data and installer verification.
7. Keep advanced UI sizing disabled until every required component and resource field is approved.
