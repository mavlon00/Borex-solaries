# Borex Solaris - Phase 1 Engineering Decision Package

**Date:** 2026-12-24  
**Status:** Formal evidence and decision package; not an engineering approval  
**Methodology version:** `1.0.0`

## 1. Documentation and source review

The following existing Phase 1 documents were reviewed:

- [docs/CALCULATION_METHODOLOGY.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/CALCULATION_METHODOLOGY.md:1)
- [docs/BOREX_SRS.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_SRS.md:1)
- [docs/BOREX_ARCHITECTURE.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_ARCHITECTURE.md:1)
- [docs/PHASE_1_CALCULATION_ENGINE_REPORT.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/PHASE_1_CALCULATION_ENGINE_REPORT.md:1)
- [docs/PHASE_1_ENGINEERING_CONFIGURATION_REPORT.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/PHASE_1_ENGINEERING_CONFIGURATION_REPORT.md:1)
- [docs/PHASE_1_ENGINEERING_APPROVAL_REPORT.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/PHASE_1_ENGINEERING_APPROVAL_REPORT.md:1)

Primary evidence sources used:

- JRC PVGIS official overview and API documentation.
- Victron Energy official product page and official MultiPlus-II datasheet.
- Pylontech official regional product page only; no official US5000 datasheet was conclusively verified and extracted.
- Trinasolar official download/product pages only; no exact panel datasheet was verified.

No third-party manufacturer listing was used as the basis for an electrical specification.

## 2. PVGIS 5.3 solar-resource decision

### 2.1 Official API contract

Official JRC PVGIS API entry point:

- <https://re.jrc.ec.europa.eu/api/v5_3/tool_name?param1=value1&param2=value2&...>

PVGIS API documentation:

- <https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-5/api-non-interactive-service_en>

Confirmed:

- API calls use HTTP GET.
- POST and unknown request methods are rejected.
- JSON is available through `outputformat=json`.
- API calls are limited to 30 calls/second per IP.
- Excess simultaneous work may return HTTP 529.
- Invalid inputs return JSON error messages.
- Out-of-range values and unavailable locations must be handled as source errors.
- JRC announced scheduled PVGIS service interruption from 23 December 2026 through 3 January 2027 inclusive.

The live PVGIS endpoint could not be queried for a geographic yield record during this task because of the scheduled outage.

### 2.2 Required PVcalc location and system inputs

From the official API documentation, the grid-connected PVcalc tool includes:

Required:

- `lat`: decimal latitude.
- `lon`: decimal longitude.
- `peakpower`: installed kWp.

Commonly relevant optional fields:

- `loss`: total system-loss input in percent.
- `pvtechchoice`: PV technology.
- `mountingplace`: free-standing or building-mounted.
- `angle`: fixed tilt angle.
- `aspect`: azimuth.
- `usehorizon`: whether horizon height is used.
- `userhorizon`: custom horizon height series.
- `raddatabase`: radiation database.
- `outputformat`: response format.

The exact available range and defaults must be read from the live API or official documentation before a production integration.

### 2.3 PV output and irradiation fields

The API documentation identifies PVGIS PVcalc as a grid-connected PV and irradiation tool. The output boundary is controlled by whether fixed/tracking, system capacity, orientation, mounting, and `loss` are supplied.

PVGIS data should not be accepted without recording:

- Location coordinates.
- Radiation database.
- PV technology.
- Mounting configuration.
- Tilt and azimuth.
- Horizon treatment.
- `peakpower`.
- `loss`.
- Result period.
- Monthly or annual result fields.
- Output format and API version.

No geographic yield value was inserted.

### 2.4 Mock fixture status

No mocked geographic PVGIS response is included because a live verified response could not be obtained during the PVGIS service outage.

No JSON fixture should be added with fabricated `E_y`, `E_m`, `H`, or location fields.

### 2.5 Global Solar Atlas fallback

Fallback sources:

- Global Solar Atlas: <https://globalsolaratlas.info/>
- Atlas API: `https://api.globalsolaratlas.info/`

The Atlas can provide location-specific irradiation and PV electricity output. It should be used as a fallback only after:

- The exact API record is documented.
- The dataset/date is captured.
- The output boundary is identified.
- Existing system-loss inputs are recorded.
- Atlas versus PVGIS values are not silently mixed.

NASA POWER remains unsuitable as a direct PV-yield source without a separately approved irradiation-to-PV conversion methodology.

## 3. Victron MultiPlus-II exact candidate

### 3.1 Regional variant

Candidate:

- Manufacturer: Victron Energy.
- Model family: MultiPlus-II 48/5000/70-50.
- Official datasheet: <https://www.victronenergy.com/upload/documents/Datasheet-MultiPlus-II-inverter-charger-EN-.pdf>
- Document PDF metadata: Created 23 June 2026, modified 23 June 2026; 2 pages.
- Verification status: provisional candidate; not an approved production record.

The datasheet is a 230 V MultiPlus-II family datasheet. It does not prove that this exact regional variant is approved for Nigerian 230 V installation or for every combination of external MPPT, battery, and PV equipment.

### 3.2 Verified datasheet fields

| Field | Datasheet result | Verification status |
|---|---|---|
| Inverter DC system | 48 V | Verified in the official datasheet |
| DC operating range | 38-66 V | Verified in the official datasheet |
| AC output | 230 VAC +/-2% | Verified in the official datasheet |
| AC output frequency | 50 Hz +/-0.1% | Verified in the official datasheet |
| Apparent power | 5000 VA | Verified in the official datasheet |
| Continuous real power at 25°C | 4000 W | Verified in the official datasheet |
| Peak power | 9000 W | Verified in the official datasheet |
| Maximum efficiency | 95% | Verified in the official datasheet |
| Maximum battery charge current | 70 A | Verified in the official datasheet |

The following fields remain missing:

- Exact rated power factor used for kW/kVA conversion.
- Peak-power duration and recovery limits.
- Complete 40°C/65°C continuous output and derating table.
- Exact surge/peak duration.
- Battery type and inverter-compatible battery/BMS requirements.
- Communication protocol and required BMS settings.
- Whether external solar MPPT equipment is required.
- MPPT voltage, current, and PV input power limits.

The existing `inverterCatalogue` now contains this candidate as `provisional` with these exact verified fields and missing fields left undefined.

### 3.3 Datasheet fields not approved

No continuous inverter recommendation should use this record until the remaining fields are approved and the exact regional datasheet revision is confirmed.

## 4. Pylontech US5000 battery record

Official Pylontech sources reviewed:

- <https://www.pylontech.us/product/US5000>
- <https://en.pylontech.com.cn/product/US5000>
- Pylontech US5000 page variants for official regional product families.

An exact official Pylontech US5000 datasheet PDF and installation manual could not be conclusively identified and extracted during this task.

The following values therefore remain missing and must not be added:

- Nominal voltage.
- Nominal capacity.
- Usable energy.
- Manufacturer-recommended DoD.
- Maximum DoD.
- Continuous discharge current.
- Peak current.
- Peak duration.
- Charge-current limit.
- Charge-voltage limits.
- Operating and storage temperature limits.
- Temperature derating.
- BMS protections.
- Communication protocol.
- Supported inverter list.
- Supported inverter-communication settings.

Existing battery catalogue arrays remain empty.

## 5. Exact Trinasolar panel record

Official Trinasolar sources reviewed:

- <https://www.trinasolar.com/us/pv-module>
- <https://www.trinasolar.com/us/download/>

No exact product model datasheet was conclusively identified and extracted.

The following fields remain missing:

- Rated wattage.
- Voc.
- Vmp.
- Isc.
- Imp.
- Temperature coefficient of Voc.
- Temperature coefficient of power.
- Maximum system voltage.
- Mechanical and electrical limits.
- Datasheet revision/date.

The panel catalogue remains empty.

## 6. Loss-accounting decision package

### 6.1 Energy flow

```text
PV array
  -> PV DC losses: temperature, mismatch, wiring, shading, soiling
  -> MPPT/controller boundary
  -> battery charge path: charging efficiency
  -> battery stored energy
  -> battery discharge path: discharge efficiency and DoD
  -> inverter DC/AC conversion
  -> appliance AC demand

Direct daytime AC path:
PV/MPPT/inverter
  -> inverter conversion loss
  -> daytime appliance AC energy

Nighttime AC path:
Battery stored energy
  -> battery discharge loss
  -> inverter conversion loss
  -> nighttime appliance AC energy
```

### 6.2 Formula map

Existing methodology:

\[
E_{\text{required from PV}}
=E_{\text{day}}
+\frac{E_{\text{night}}}{\eta_{\text{battery,RT}}}
\]

Existing battery formula:

\[
E_{\text{battery,nominal}}
=
\frac{E_{\text{AC,backup}}}
{\eta_{\text{inv}}\times DoD\times\eta_{\text{discharge}}}
\]

Usable capacity:

\[
E_{\text{usable}}
=E_{\text{nominal}}\times DoD
\]

Backup duration:

\[
t=
\frac{
E_{\text{usable}}\times\eta_{\text{discharge}}\times\eta_{\text{inv}}
}{
P_{\text{average AC}}
}
\]

PV yield:

\[
P_{\text{PV}}
=
\frac{
E_{\text{required from PV}}
}{
Y_{\text{daily}}
}
\]

or fallback:

\[
P_{\text{PV}}
=
\frac{
E_{\text{required from PV}}
}{
H_{\text{PSH}}\times PR
}
\]

### 6.3 Loss boundary decision

Confirmed methodology position:

- The PV output boundary must be explicit.
- No loss factor may be applied twice.
- PVGIS and Global Solar Atlas output may already include system losses.
- The exact losses included by the selected PVGIS call depend on `loss`, mounting, technology, orientation, horizon, and system configuration.

Proposed decision:

- Prefer a PVGIS PVcalc result that is explicitly resolved to estimated AC energy from the PV system.
- Store the exact `loss` input and all system assumptions with the result.
- Apply battery round-trip and inverter losses only to the energy path that actually crosses those boundaries.
- Do not apply an additional performance-ratio factor to PVGIS output unless a separately approved formula identifies omitted losses.
- Do not apply nighttime battery round-trip efficiency twice if it is already represented by another inverter/battery sizing factor.

Approval status: unresolved. The production calculation formula must not be changed until the boundary is approved.

## 7. Compatibility validation design

The following rules are mandatory before a configuration can be marked compatible:

### 7.1 Inverter/battery DC voltage

\[
V_{\text{battery,min}} \ge V_{\text{inverter,DC,min}}
\]

\[
V_{\text{battery,max}} \le V_{\text{inverter,DC,max}}
\]

All nominal voltage, minimum voltage, and maximum voltage fields must be present.

### 7.2 Battery continuous current

\[
I_{\text{battery,continuous}}
\times V_{\text{battery,nominal}}
\ge
P_{\text{inverter,DC,required}}
\]

Also verify inverter maximum battery current and battery BMS continuous-current limits.

### 7.3 Battery peak current

The peak inverter demand must not exceed:

- Battery peak current capability.
- Battery peak-duration capability.
- BMS peak limit.
- Inverter battery-current limit.

All peak-duration fields must match the same time unit and operating condition.

### 7.4 Inverter continuous and surge limits

\[
P_{\text{simultaneous,real}} \le P_{\text{inverter,continuous,real}}
\]

\[
S_{\text{simultaneous,apparent}} \le S_{\text{inverter,continuous,apparent}}
\]

\[
P_{\text{surge,scenario}} \le P_{\text{inverter,surge}}
\]

and the surge-duration constraint must be present.

### 7.5 Temperature-adjusted panel string voltage

\[
V_{\text{string,Voc,max}}
=
N_{\text{series}}
\times Voc
\times
\left(
1+
\frac{
\beta_{\text{Voc}}
\times
\left(T_{\text{minimum}}-25^\circ C\right)
}{100}
\right)
\]

The result must be less than the inverter maximum PV input voltage.

### 7.6 Vmp operating range

At the maximum operating temperature:

\[
V_{\text{string,Vmp,min}}
\le V_{\text{MPPT,min}}
\]

and:

\[
V_{\text{string,Vmp}}
\le V_{\text{MPPT,max}}
\]

Exact formulation and manufacturer temperature coefficients must be approved before implementation.

### 7.7 MPPT current

\[
I_{\text{parallel,current}}
\le I_{\text{MPPT,input,max}}
\]

\[
I_{\text{string,Isc,max}}
\times N_{\text{parallel}}
\le I_{\text{MPPT,max}}
\]

### 7.8 Maximum PV input power

\[
P_{\text{array,installed}}
\le P_{\text{inverter,PV,input,max}}
\]

Missing MPPT, input-current, input-power, inverter-surge-duration, or panel temperature data must invalidate compatibility rather than trigger a recommendation.

## 8. Decision register

| Decision | Evidence | Proposed decision | Reasoning | Risks/limitations | Required approval | Status |
|---|---|---|---|---|---|---|
| PVGIS as primary source | Official JRC API/overview documentation | Use PVGIS 5.3 PVcalc for location-specific PV yield | Direct, location-specific, documented API and result boundary | Service outage; 5.3 vs 6 beta; source coverage | Engineering and product approval | Recommendation |
| PVGIS version | JRC lists 5.3 production and 6 beta | Use 5.3 production first | Avoid beta behavior for Phase 1 | Dataset period and regional coverage | Engineering approval | Unresolved |
| Loss input | PVGIS exposes `loss` and system configuration | Store `loss` and all assumptions | Prevents silent or duplicated losses | Exact field list and included losses must be verified | Engineering approval | Unresolved |
| Atlas fallback | Official Atlas API and PV yield tool | Use only for location-level fallback | Independent, documented global source | Dataset period and loss boundary less certain | Engineering approval | Recommendation |
| NASA fallback | NASA POWER API provides irradiation, not preconfigured PV yield | Do not use directly | Conversion to yield is separate | Wrong yield boundary if converted incorrectly | Engineering approval | Excluded |
| Victron candidate | Exact official PDF fields | Keep provisional with verified fields only | Datasheet evidence is manufacturer-authenticated | Regional variant, surge duration, PF, MPPT missing | Engineering approval | Provisional |
| Pylontech US5000 | Official product page only | Keep catalogue empty | Exact datasheet could not be extracted | Incomplete electrical limits | Datasheet/engineering approval | Unresolved |
| Trinasolar panel | Official family/download pages only | Keep catalogue empty | No exact model datasheet | No exact electrical values | Datasheet/engineering approval | Unresolved |
| Loss boundary | Existing methodology formula | Require explicit AC/DC boundary for each source | Avoid double-counting | Exact formula still unresolved | Engineering approval | Unresolved |
| Inverter surge duration | Victron peak power exists; duration missing | Do not mark surge compatible | Peak power without duration is insufficient | Inverter may support short peak only | Datasheet/engineering approval | Unresolved |
| Battery compatibility | No battery datasheet verified | No battery/inverter recommendation | Missing voltage, current and BMS limits | Unsafe recommendation risk | Datasheet/engineering approval | Unresolved |
| Array compatibility | Existing methodology requires MPPT/string checks | Invalidate missing MPPT/panel fields | Prevent false compatibility | Full temperature and string rules not implemented | Datasheet/engineering approval | Unresolved |

## 9. Verified versus provisional data

### Verified facts

- JRC PVGIS API entry point and GET/rate-limit/error behavior.
- PVGIS PVcalc location and system-loss inputs.
- PVGIS 5.3 production versus PVGIS 6 beta status.
- PVGIS service outage through 3 January 2027.
- Victron 48/5000/70-50 datasheet fields listed in Section 3.

### Provisional data

- Victron candidate record.
- Legacy appliance preset wattage and starting values.

### Unapproved/missing data

- Pylontech US5000 battery values.
- Trinasolar exact panel values.
- Exact Nigerian coordinate yield records.
- Exact surge durations.
- Battery DoD and discharge efficiency.
- Loss boundary and performance-ratio application.
- MPPT/string compatibility specifications.

## 10. Configuration changes

The inverter catalogue was updated with a candidate-only `Victron MultiPlus-II 48/5000/70-50` record containing:

- 48 V DC nominal system.
- 38-66 V DC range.
- 230 VAC ±2%.
- 50 Hz ±0.1%.
- 5000 VA apparent output.
- 4000 W continuous output at 25°C.
- 9000 W peak output.
- 95% maximum efficiency.
- 70 A charge current.
- 48 V supported battery voltage.
- Provisional status.
- Official PDF source URL and PDF metadata.

The record leaves `peakPowerDurationSeconds`, `mpptVoltageRangeV`, `mpptCurrentLimitA`, `ratedPowerFactor`, and exact regional compatibility missing.

No Pylontech or Trinasolar record was added.

No Nigerian geographic yield record was added.

No production calculation formula or UI advanced recommendation was enabled.

## 11. Verification

The candidate record is covered by configuration tests.

Verification results:

- `npm test`: PASS, 26 tests.
- `npx tsc -b --pretty false`: PASS.
- `npm run build`: PASS.

No UI redesign or feature implementation is included.
