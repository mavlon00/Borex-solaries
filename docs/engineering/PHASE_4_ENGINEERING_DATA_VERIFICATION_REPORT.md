# Phase 4 Engineering Data Verification Report

**Final status:** SOFTWARE COMPLETE — DATA/APPROVAL BLOCKED  
**Catalogue version:** `phase4-official-1`

## Verification summary

The repository now has database-backed component governance and official-source records.

| Component | Exact model | Status | Critical missing fields |
|---|---|---|---|
| Inverter | Victron MultiPlus-II 48/5000/70-50 | PROVISIONAL | Surge duration, temperature derating, battery-side continuous/peak power and current |
| Battery | Pylontech US5000 | PROVISIONAL | Operating-voltage range, maximum charge voltage, minimum discharge voltage, approved inverter compatibility |
| Panel | Trinasolar TSM-NEG9RH.25 445 W | VERIFIED | None for the required panel electrical fields |
| Controller | Victron SmartSolar MPPT 250/70-Tr | PROVISIONAL | Exact MPPT operating voltage range and channel limits |

## Official evidence

### Victron MultiPlus-II

- Product page: https://www.victronenergy.com/inverters-chargers/multiplus-ii
- Datasheet: https://www.victronenergy.com/upload/documents/Datasheet-MultiPlus-II-inverter-charger-EN-.pdf
- Verified fields: 4000 W continuous real power, 5000 VA continuous apparent power, 9000 W peak power, 95% maximum efficiency, 38-66 V DC range, 70 A charge current, 230 V / 50 Hz output, 48 V battery support.
- The 4000 W / 5000 VA power-factor value is stored as a derived 0.8 value, not a manufacturer-rated power-factor field.
- Missing: surge duration, exact rated power factor, temperature derating, battery-side continuous/peak power and current.

### Pylontech US5000

- Product API: https://www.pylontech.us/prod-api/api/product/US5000
- Datasheet: https://www.pylontech.us/profile/upload_us/2026/02/03/US%205000%20Spec_1770087922593.pdf
- Datasheet revision: `EN-SD-250424`
- Verified fields: 48 V nominal, 4.8 kWh nominal, 4.56 kWh usable, 95% DoD, 100 A normal charge/discharge, 101-120 A for 15 minutes, 121-200 A for 15 seconds, RS485/CAN, -10 to 55 C discharge.
- The 100 Ah value is derived from 4.8 kWh / 48 V and is marked as derived.
- Missing: complete operating-voltage range, maximum charge voltage, minimum discharge voltage, manufacturer-approved inverter compatibility.

### Trinasolar TSM-NEG9RH.25

- Product page: https://www.trinasolar.com/us/n-445w-tsm-neg9rh-25/
- Datasheet: https://www-cdn.trinasolar.com/wwwstorage/sites/17/DT-M-0130-NA-EN-A-Datasheet_Vertex-S_NEG9RH.25_2026_A.pdf
- Datasheet revision: `DT-M-0130-NA-EN-A / 2026_A`
- Verified fields: 445 W, Voc 35.7 V, Vmp 29.9 V, Isc 15.84 A, Imp 14.89 A, 1500 V DC system voltage, temperature coefficients, 30 A fuse rating, operating temperature range.

### Victron SmartSolar MPPT 250/70-Tr

- Datasheet: https://www.victronenergy.com/upload/documents/Datasheet-SmartSolar-charge-controller-MPPT-250-60-and-250-70-EN.pdf
- Verified fields: 12/24/36/48 V battery support, 250 V maximum PV voltage, 35 A maximum PV short-circuit current, 4000 W nominal PV power at 48 V, 70 A charge current, -30 to 60 C operating range.
- Missing: exact MPPT operating voltage range and channel-specific limits.

## Verification rules

- `VERIFIED` requires exact identity, official source, document revision, required fields, and source traceability.
- `PROVISIONAL` may display official or derived values but cannot be used for production recommendation.
- `MISSING`, `REJECTED`, and `EXPIRED` cannot pass production eligibility.
- Component specification verification is separate from system compatibility verification.

## Production recommendation decision

Production recommendations remain unsafe to enable because:

- The inverter, battery, and controller are provisional.
- The exact source contract for a live solar resource is unavailable.
- The advanced methodology remains `3.0.0-draft` and is not approved for production.
