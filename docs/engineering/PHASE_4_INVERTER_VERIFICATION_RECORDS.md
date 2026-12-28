# Phase 4 Inverter Verification Records

## Victron MultiPlus-II 48/5000/70-50

**Status:** PROVISIONAL

### Official source

- https://www.victronenergy.com/upload/documents/Datasheet-MultiPlus-II-inverter-charger-EN-.pdf
- Product page: https://www.victronenergy.com/inverters-chargers/multiplus-ii

### Supported fields

- 4000 W continuous real power at 25 C.
- 5000 VA continuous apparent power.
- 9000 W peak power.
- 95% maximum efficiency.
- 38-66 V DC input range.
- 70 A maximum battery charge current.
- 230 V AC output.
- 50 Hz output.
- 48 V supported battery voltage.

### Derived field

- Rated power factor `0.8` is derived from 4000 W / 5000 VA and is not represented as a manufacturer-rated power-factor specification.

### Missing critical fields

- Surge duration at 9000 W.
- Exact rated power factor.
- Temperature derating.
- Battery-side continuous power.
- Battery-side peak power.
- Battery-side peak duration.
- Battery-side maximum current.

### Decision

The record is PROVISIONAL and cannot be used for production recommendation or compatibility PASS.
