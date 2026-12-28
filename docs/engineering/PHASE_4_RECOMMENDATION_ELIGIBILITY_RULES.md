# Phase 4 Recommendation Eligibility Rules

## States

- `MATHEMATICALLY_VALID`
- `ENGINEERING_DATA_INCOMPLETE`
- `COMPATIBILITY_FAILED`
- `SOLAR_RESOURCE_UNAVAILABLE`
- `PROVISIONAL`
- `PRODUCTION_ELIGIBLE`

## Rules

1. Invalid inputs throw a controlled validation error.
2. A compatibility `FAIL` produces `COMPATIBILITY_FAILED`.
3. Missing solar resource produces `SOLAR_RESOURCE_UNAVAILABLE`.
4. A provisional selected component produces `PROVISIONAL`.
5. Missing verified components produce `ENGINEERING_DATA_INCOMPLETE`.
6. Unavailable compatibility produces `ENGINEERING_DATA_INCOMPLETE`.
7. Unapproved methodology produces `PROVISIONAL`.
8. `PRODUCTION_ELIGIBLE` requires all gates to pass.

## Current result

The current backend result is not production eligible.

The current catalogue contains:

- One verified panel.
- Provisional inverter, battery, and controller.
- No verified complete system.

The PVGIS provider is currently unavailable.

The methodology remains draft.

## Frontend behavior

The frontend displays:

- Eligibility state.
- Eligibility reason.
- Compatibility status.
- Missing-data warnings.
- Component verification status.
- Datasheet/source links.
- Provider availability.

No missing or provisional value is displayed as zero or verified.
