# Phase 3 — Engineering Data Requirements

**Status:** Data governance requirements implemented  
**Implementation status:** Structured validation implemented; no verified records populated  
**Catalogue population:** Not authorized

## 1. Purpose

This document defines the minimum traceable data required before any inverter, battery, panel, controller, or solar-resource record can be used for an engineering recommendation.

No guessed specification or sample wattage may be presented as verified.

## 2. Data governance principles

Every component record must have:

- Manufacturer
- Exact model
- Datasheet or official source
- Specification revision or publication date
- Electrical ratings
- Operating limits
- Verification status
- Reviewer
- Review date
- Limitations

Every solar-resource record must have:

- Location or coordinates
- Source and dataset version
- Period or update date
- Unit
- Output boundary
- System assumptions
- Included losses
- Separate losses
- Limitations
- Retrieval method

### 2.1 Specification verification and compatibility verification

Component specification verification and system compatibility verification are separate gates.

**Component specification verification** answers:

- Is the exact manufacturer and model identified?
- Is the official datasheet or source traceable?
- Is the specification revision recorded?
- Are the required electrical ratings and operating limits complete?
- Are missing fields explicitly identified?
- Has engineering review approved the record?

**System compatibility verification** answers:

- Does the selected inverter support the selected battery voltage?
- Does the battery bank provide sufficient continuous and peak power?
- Does the battery bank satisfy charge-current and topology limits?
- Does the selected array satisfy controller voltage, current, and power limits?
- Does the selected array configuration satisfy series/parallel restrictions?
- Does the selected system satisfy the approved operating-temperature and derating rules?

A component may be specification-verified and still fail system compatibility. A compatibility result must not be used to upgrade a provisional specification to verified.

### 2.2 Mathematically valid versus physically supported

The following are distinct:

- **Mathematically valid input:** a number satisfies a formula's numeric domain, such as `0 < efficiency <= 1`.
- **Physically supported specification:** a component record is traceable to an approved datasheet and the value is valid for the stated operating condition.

A mathematically valid efficiency or power factor is not evidence that a real component supports that value. A physically supported component specification must pass the component verification gate before it can be used in a recommendation.

## 3. Verification statuses

### Verified

A record is verified only when:

- The exact model is identified.
- The official source is traceable.
- The specification revision is recorded.
- Required fields are reviewed.
- Missing fields are explicitly marked.
- Engineering review approves the record.

### Provisional

A provisional record may be used for UI display or development only.

It must carry a visible warning and must not be used for a production recommendation.

### Missing

Missing data must produce an unavailable result or a warning. It must not be replaced by a default.

## 4. Appliance data

The current catalogue contains provisional legacy appliance values.

Required fields:

- Name
- Category
- Aliases
- Exact model where applicable
- Suggested wattage
- Wattage editable flag
- Power factor
- Starting multiplier
- Starting duration
- Source
- Verification status
- Limitations

Current state:

- Legacy wattages are provisional.
- Starting multipliers are legacy UI values.
- Power-factor values are absent.
- No appliance record is verified.

## 5. Inverter data

### Required fields

- Manufacturer
- Exact model and regional variant
- Datasheet URL
- Datasheet revision/date
- Continuous real-power rating
- Continuous apparent-power rating in VA or kVA
- Rated power factor
- Inverter conversion efficiency
- Surge power
- Surge duration at the stated surge power
- AC voltage
- AC frequency
- Temperature derating curve or approved operating-temperature derating
- DC input voltage range
- DC nominal voltage
- Battery-side continuous power limit
- Battery-side peak power limit
- Battery-side peak duration
- Maximum battery-side current
- Charge-current limit
- Supported battery voltages
- MPPT voltage range
- MPPT current limit
- Maximum PV input power
- Communication or battery compatibility
- Verification status
- Limitations

### Candidate: Victron MultiPlus-II 48/5000/70-50

Current repository state:

- The candidate is provisional.
- The repository identifies a Victron official datasheet candidate.
- The current catalogue includes continuous real power, apparent power, surge power, efficiency, DC range, charge current, and supported battery voltage.
- The repository explicitly notes missing surge duration, rated power factor, exact derating, and exact compatibility.

The candidate is not approved.

No exact regional variant or datasheet revision is approved for production.

The candidate must not be used for a recommendation until:

- Surge duration is recorded at the stated surge power.
- Continuous VA and rated power factor are explicitly verified.
- Temperature derating is recorded or an approved no-derating rule is documented.
- Battery-side continuous and peak power limitations are verified.
- The exact regional variant and datasheet revision are recorded.

## 6. Battery data

### Required fields

- Manufacturer
- Exact model
- Datasheet URL
- Datasheet revision/date
- Nominal voltage
- Nominal capacity in Ah
- Nominal capacity in kWh
- Recommended depth of discharge
- Continuous discharge current
- Peak discharge current
- Peak discharge duration
- Charge-current limit
- BMS characteristics
- Operating temperature range
- Cycle-life data where relevant
- Supported inverter IDs
- Series/parallel restrictions
- Communication protocol
- Verification status
- Limitations

### Candidate: Pylontech US5000

Current repository state:

- The candidate is not in the battery catalogue.
- No exact official datasheet has been approved by the repository.
- Nominal voltage, capacity, DoD, discharge current, peak duration, charge limit, BMS, and inverter compatibility remain missing.

The candidate is not approved.

## 7. Solar panel data

### Required fields

- Manufacturer
- Exact model
- Datasheet URL
- Datasheet revision/date
- Rated wattage
- Voc
- Vmp
- Isc
- Imp
- Maximum system voltage
- Temperature coefficient of Voc
- Temperature coefficient of power
- Temperature coefficient of Isc
- Maximum series fuse rating
- Mechanical and certification limits
- Verification status
- Limitations

### Candidate: Trina Solar modules

Current repository state:

- No exact Trina model is selected.
- No exact panel datasheet is approved.
- No electrical specification is populated.

The candidate is not approved.

## 8. Controller and PV input data

The current repository has no approved controller catalogue.

Required fields:

- Manufacturer
- Exact model
- Nominal battery voltage
- MPPT voltage range
- MPPT current limit
- Maximum PV input power
- Maximum PV input voltage
- Maximum output charging current
- Number of MPPT channels
- Channel current limits
- Temperature derating
- Supported battery chemistry
- Communication compatibility
- Verification status
- Limitations

## 9. Solar-resource data

### Primary candidate

**PVGIS 5.3**

The repository's existing engineering approval report identifies PVGIS 5.3 as the strongest candidate for transparent location and API-based yield retrieval.

Before integration:

- Approve PVGIS 5.3 or a later explicitly named version.
- Approve coordinates or location coverage.
- Approve dataset period.
- Approve module technology.
- Approve tilt and azimuth.
- Approve system losses.
- Approve output boundary.
- Store dataset version and retrieval date.
- Record limitations.

### Fallback candidate

**Global Solar Atlas**

Global Solar Atlas is a potential fallback.

The exact output boundary and loss composition must be verified before use.

### Not a direct replacement

**NASA POWER**

NASA POWER must not be treated as a direct PV-yield replacement without:

- An approved irradiation-to-PV conversion model
- Explicit module assumptions
- Explicit orientation assumptions
- Explicit loss boundary
- Validation against a known yield source

### Required record fields

- Location name
- Latitude and longitude
- Source
- Dataset/version
- Data period
- Retrieval date
- Parameter type
- Unit
- Daily yield or PSH
- Performance ratio
- Tilt and azimuth
- Module technology
- Included losses
- Excluded losses
- Output boundary
- Confidence
- Limitations

The output boundary must explicitly state whether the record represents:

- Panel/DC array output
- PV-array output before inverter conversion
- AC output after inverter conversion
- A different named boundary

The record must also state which losses are already included and which remain to be applied.

## 10. Loss-accounting governance

The current repository has no approved loss boundary.

Required decision:

- Whether the source yield is panel/DC output or AC output
- Whether inverter efficiency is included
- Whether battery charging efficiency is included
- Whether battery discharge efficiency is included
- Whether battery round-trip efficiency is included
- Whether wiring loss is included
- Whether shading loss is included
- Whether soiling loss is included
- Whether temperature loss is included
- Whether the performance ratio already includes those losses

The same loss must not be applied twice.

### 10.1 Battery sizing energy boundary

Battery sizing must use the following named boundaries:

1. **AC load energy** — energy required at the AC load or inverter output boundary.
2. **Inverter conversion loss** — the inverter efficiency applied once when converting battery DC energy to AC load energy.
3. **Battery discharge loss** — the battery discharge efficiency applied once when converting stored battery energy to inverter DC input.
4. **Depth of discharge** — the fraction of nominal battery energy that may be used.
5. **Nominal battery energy** — the required nominal kWh before usable-energy and DoD limits.

The required chain is:

```text
AC load energy
  -> divide once by inverter efficiency
  -> divide once by battery discharge efficiency
  -> divide once by depth of discharge
  -> nominal battery energy
```

The usable battery energy is:

```text
nominal battery energy x depth of discharge
```

Battery charging loss is not applied in the battery-sizing chain. It belongs to the PV-side recharge requirement.

### 10.2 PV sizing energy boundary

PV sizing must use the following named boundaries:

1. **AC daytime demand** — daytime AC energy required by loads.
2. **AC nighttime demand** — nighttime AC energy required by loads.
3. **Battery charging loss** — applied once when PV energy charges the battery.
4. **Battery discharge loss** — applied once when battery energy supplies nighttime AC loads.
5. **Inverter efficiency** — applied once when AC loads are supplied from DC energy.
6. **PV-side losses** — temperature, shading, soiling, and other array-side losses.
7. **Wiring losses** — DC/AC wiring losses at the approved boundary.
8. **Solar-resource output boundary** — the exact boundary represented by the selected yield or PSH record.

The proposed chain is:

```text
AC daytime demand
  -> divide once by inverter efficiency
  -> add PV-side and wiring losses once

AC nighttime demand
  -> divide once by inverter efficiency
  -> divide once by battery discharge efficiency
  -> divide once by battery charging efficiency
  -> add PV-side and wiring losses once
```

The actual formula may be represented by separate efficiency factors or by an approved combined factor only when the source boundary and factor composition are explicitly documented.

The selected solar-resource record must state whether it already includes PV-side, wiring, inverter, or battery-path losses. If the source already includes a loss, the corresponding Borex factor must not be applied again.

### 10.3 Exact-once efficiency rule

Every efficiency factor must be applied exactly once at its named boundary.

The implementation or test fixture must identify:

- Factor name
- Boundary where it applies
- Source or assumption
- Whether the source yield already includes it
- Whether it is applied upstream or downstream

No factor may be silently combined with a second factor that represents the same loss.

### 10.4 Physical compatibility gate

After specification verification, a separate compatibility gate must verify:

- Inverter/battery voltage
- Battery continuous and peak power
- Battery charge-current limit
- Battery topology
- Inverter battery-side limits
- Array/controller voltage, current, and power
- Series/parallel topology
- Temperature-adjusted array limits

The compatibility gate must return a structured pass/fail result and must not infer missing physical support.

## 11. Source metadata schema

A traceable source record should include:

```text
sourceName
sourceUrl
documentTitle
documentRevision
publicationOrRevisionDate
accessedAt
geographicCoverage
limitations
reviewer
reviewDate
verificationStatus
```

## 12. Required approval gates

No component or solar record may enter the verified catalogue until:

1. Exact model and source are recorded.
2. Required fields are complete.
3. Missing fields are explicitly identified.
4. Engineering review approves the data.
5. The record is linked to a methodology version.
6. The record has a traceable source and revision.
7. The record has a validation test.

### 12.1 Component specification gate

The component specification gate requires complete source traceability and approved ratings for the component.

### 12.2 System compatibility gate

The system compatibility gate requires explicit selected components and approved operating conditions. It must test the interfaces between components.

The two gates must remain separate in tests and saved results.

## 13. Data currently missing

- Verified appliance power factors
- Verified appliance surge durations
- Verified inverter candidate fields
- Pylontech US5000 specification record
- Exact Trina panel specification record
- Controller catalogue
- Location-specific PVGIS record
- Global Solar Atlas fallback record
- Approved Nigerian solar-resource record
- Approved loss boundary
- Approved battery/inverter compatibility matrix
- Approved panel/controller compatibility matrix
- Approved inverter surge-duration and temperature-derating fields
- Approved battery-side continuous and peak power limitations
- Approved PV-side and wiring loss factors
- Approved solar-resource output boundary definitions

## 14. Implemented data-governance behavior

The repository now contains:

- Structured TypeScript component specification types.
- Component validation for inverter, battery, panel, and controller records.
- Separate specification verification and compatibility validation functions.
- A backend catalogue with an explicit version and zero populated records.
- A controlled unavailable solar-provider contract.
- Persisted catalogue version and source traceability in engineering calculation records.

No record is automatically promoted to verified. A verified record must still pass compatibility checks.
