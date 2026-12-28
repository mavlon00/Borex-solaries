# Phase 4 Component Catalogue Specification

## Catalogue architecture

The catalogue is database-backed and versioned.

Tables:

- `EngineeringComponent`
- `EngineeringCatalogueSnapshot`
- `EngineeringCalculation.componentSnapshot`

The current snapshot is `phase4-official-1`.

## Component record

Each component includes:

- Unique ID.
- Category.
- Model key.
- Manufacturer.
- Exact model.
- Regional variant.
- Specification JSON.
- Field-level source JSON.
- Source-reference JSON.
- Limitations JSON.
- Verification status.
- Verification date.
- Reviewer.
- Catalogue version.
- Effective date.
- Deprecation date.
- Creation/update timestamps.

## Approval workflow

Administrative endpoints require:

- JWT authentication.
- `ADMIN` database role.
- `EngineeringAdminGuard`.

Admin endpoints:

- `POST /api/v1/engineering/catalogue/components`
- `PATCH /api/v1/engineering/catalogue/components/:id`
- `POST /api/v1/engineering/catalogue/components/:id/deprecate`

Ordinary users can retrieve the current catalogue and component details.

## Versioning and reproducibility

Every component update creates a new catalogue version and snapshot.

Engineering calculations persist:

- `catalogueVersion`
- `componentSnapshot`
- original inputs
- result
- methodology version
- solar-resource reference

Existing saved calculations are not rewritten by a catalogue update.

## Validation

The service rejects:

- Missing manufacturer/model.
- Missing official source or document revision for verified components.
- Missing critical component fields for verified components.
- Duplicate category/model-key identifiers.
- Invalid or non-finite physical ratings.
- Invalid efficiency/power-factor domains.
- Contradictory voltage ranges.

Provisional components remain visible but cannot pass production eligibility.
