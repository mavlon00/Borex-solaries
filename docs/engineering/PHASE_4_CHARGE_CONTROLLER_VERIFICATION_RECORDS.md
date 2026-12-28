# Phase 4 Charge Controller Verification Records

## Victron SmartSolar MPPT 250/70-Tr

**Status:** PROVISIONAL

### Official source

- Datasheet: https://www.victronenergy.com/upload/documents/Datasheet-SmartSolar-charge-controller-MPPT-250-60-and-250-70-EN.pdf

### Supported fields

- 12/24/36/48 V battery support.
- 250 V absolute maximum PV voltage.
- 35 A maximum PV short-circuit current.
- 4000 W nominal PV power at 48 V.
- 70 A maximum battery charge current.
- Full output up to 40 C.
- -30 to 60 C operating range.

### Missing critical fields

- Exact MPPT operating voltage range.
- Channel-specific limits.

### Decision

The controller is PROVISIONAL. Its verified hard limits are useful, but missing MPPT operating range prevents a production compatibility PASS.
