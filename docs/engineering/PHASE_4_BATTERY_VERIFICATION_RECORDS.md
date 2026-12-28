# Phase 4 Battery Verification Records

## Pylontech US5000

**Status:** PROVISIONAL

### Official sources

- Datasheet: https://www.pylontech.us/profile/upload_us/2026/02/03/US%205000%20Spec_1770087922593.pdf
- Product API: https://www.pylontech.us/prod-api/api/product/US5000
- Datasheet revision: `EN-SD-250424`

### Supported fields

- 48 V nominal voltage.
- 4.8 kWh nominal capacity.
- 4.56 kWh usable capacity.
- 95% depth of discharge.
- 100 A normal charge/discharge.
- 101-120 A maximum for 15 minutes.
- 121-200 A peak for 15 seconds.
- RS485/CAN communication.
- -10 to 55 C discharge temperature.
- Maximum 20 modules per string on the datasheet.

### Derived field

- 100 Ah is derived from 4.8 kWh / 48 V.

### Missing critical fields

- Complete operating-voltage range.
- Maximum charge voltage.
- Minimum discharge voltage.
- Manufacturer-approved inverter compatibility.

### Decision

The record is PROVISIONAL. Its nominal voltage and current limits are useful for calculation, but the missing operating-voltage and compatibility fields prevent production eligibility.
