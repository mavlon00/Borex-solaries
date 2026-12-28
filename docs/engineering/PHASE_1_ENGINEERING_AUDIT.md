# Borex Solaris - Phase 1 Engineering Audit

**Audit date:** 2026-12-24  
**Audit scope:** Existing frontend prototype, mandatory requirements documents, and production build  
**Status:** Audit only - no implementation changes made

## 1. Executive summary

Borex Solaris currently contains a polished, mobile-first React dashboard prototype with an appliance/load calculator and browser-local saved projects. The dashboard layout and visual identity are consistent enough to serve as a UI foundation, but the product is not yet production-ready.

The primary risk is engineering correctness. The current calculation code is embedded in the React component, does not preserve separate day and night durations, omits power factor and inverter efficiency, uses arbitrary surge and system-sizing assumptions, and does not implement the approved deterministic methodology. The current values must be treated as indicative UI estimates, not deployable engineering recommendations.

There is no authentication, backend, database, payment integration, entitlement enforcement, report generation, calculation-history API, or engineering test suite. The production build also fails because React type declarations are absent from the package configuration.

**Production build result:** FAIL. `npm run build` stops in TypeScript compilation with missing React declarations and implicit-`any`/missing-JSX diagnostics.

**Overall readiness:** The UI foundation is suitable for continued development, but the application foundation is not suitable for a Phase 1 launch until engineering logic, persistence, authentication, subscriptions, and testing are implemented.

## 2. Existing project architecture

The audited workspace is a standalone Vite application:

- React entry point: [src/main.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/main.tsx:1)
- Application state, UI, and calculation logic: [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:1)
- CSS and responsive layout: [src/styles.css](/home/mavlon/Downloads/borex-solaris-vscode/src/styles.css:1)
- Vite configuration: [vite.config.ts](/home/mavlon/Downloads/borex-solaris-vscode/vite.config.ts:1)
- Strict TypeScript configuration: [tsconfig.json](/home/mavlon/Downloads/borex-solaris-vscode/tsconfig.json:1)
- Package scripts and dependencies: [package.json](/home/mavlon/Downloads/borex-solaris-vscode/package.json:6)
- Standalone starter description: [README.md](/home/mavlon/Downloads/borex-solaris-vscode/README.md:1)

Confirmed architecture characteristics:

- One monolithic React component owns routing, UI state, appliance data, projects, and engineering formulas.
- State is held in React and localStorage.
- There are no feature folders, shared domain types, services, API modules, or calculation modules.
- There is no backend, database, server-side validation, or external API integration.
- No test files or test runner configuration are present.
- The CSS is one large responsive stylesheet.

The proposed target architecture in [docs/BOREX_ARCHITECTURE.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_ARCHITECTURE.md:1) is a modular monolith with a React frontend and NestJS/PostgreSQL backend. This has not been implemented in the audited workspace.

## 3. Current implementation inventory

| Area | Existing implementation | Evidence |
|---|---|---|
| Dashboard navigation | Five in-app views: Home, Projects, Estimate, Tools, and Profile | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:29) |
| Appliance presets | Twelve hardcoded presets with wattage and surge multiplier | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:10) |
| Appliance editing | Quantity, watts, hours, period, critical status, and delete controls | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:128) |
| Connected load | Sum of wattage multiplied by quantity | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:48) |
| Daily energy | Sum of watts x quantity x hours / 1000 | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:49) |
| Day/night energy | Derived from the one `period` and one `hours` field | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:54) |
| Peak/surge | Critical loads use surge factor; occasional loads use 60% of surge factor | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:50) |
| Inverter | Rounds peak x 1.25 upward to 500 W | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:52) |
| Battery | Night energy adjusted by backup-duration ratio and divided by 0.8 | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:56) |
| PV sizing | Daily energy x 1.25 divided by configurable peak-sun-hours | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:57) |
| Projects | Saves selected summary values to localStorage | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:62) |
| Persistence | Browser localStorage for loads and projects | [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:21) |
| Responsive UI | Mobile and desktop breakpoints in one stylesheet | [src/styles.css](/home/mavlon/Downloads/borex-solaris-vscode/src/styles.css:29) |

## 4. Features already working

Confirmed in source, not yet production-certified:

- Responsive visual dashboard and bottom navigation.
- Preset appliance selection and custom appliance entry.
- Quantity, wattage, usage hours, usage-period, and critical/occasional controls.
- Live connected-load and simple energy calculations.
- Local browser project saving and searching.
- Local appliance persistence.
- Mobile and desktop layouts.

The runtime was not used to claim behavioral success beyond source verification.

## 5. Incomplete features

Phase 1 gaps confirmed in the implementation:

- Registration, login, logout, refresh tokens, and account profiles.
- Server-side account and calculation ownership.
- Saved calculation reopening and version preservation.
- Calculation deletion, although appliance deletion exists.
- Advanced load analysis.
- Power-factor-aware apparent power.
- Inverter efficiency and component derating.
- Manufacturer surge-duration verification.
- Lithium battery discharge-current and BMS compatibility.
- Location-aware solar resource data.
- Panel customization and alternatives.
- PDF and shareable reports.
- Subscription status, trial entitlement, Paystack payment, and webhook processing.
- AI explanations.
- Installation guidance beyond static reference content.
- Backend APIs and database migrations.

These features are not present or are represented only as static UI copy.

## 6. Critical bugs and technical debt

### Critical

1. **Production build fails.** Missing `@types/react` and `@types/react-dom` causes TypeScript and JSX declaration failures. [package.json](/home/mavlon/Downloads/borex-solaris-vscode/package.json:11), [tsconfig.json](/home/mavlon/Downloads/borex-solaris-vscode/tsconfig.json:2)
2. **No engineering methodology versioning.** Results have no methodology version or assumptions in the result model. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:48)
3. **Both mode double-counts energy.** `Both` is treated as both Day and Night, while a single-hours field is used for both sums. This can make daytime plus nighttime differ from, and exceed, daily energy. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:54)
4. **Battery sizing is not methodology-compliant.** It uses night energy, `backup/12`, a cap of 1.5, and fixed 0.8 denominator. It ignores inverter efficiency, battery round-trip efficiency, discharge efficiency, and BMS/discharge limits. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:56)
5. **PV sizing is not location-aware and not consistent with the approved methodology.** It applies 25% to daily energy and divides by a UI peak-sun-hour value. It ignores day/night battery recharge losses and location yield. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:57)

### High

6. **One duration cannot represent approved separate day/night inputs.** The methodology explicitly requires separate `daytimeHours` and `nighttimeHours`, while the UI stores only `hours` plus `period`. [CALCULATION_METHODOLOGY.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/CALCULATION_METHODOLOGY.md:74), [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:5)
7. **Surge logic is an unapproved heuristic.** Critical loads are multiplied by a preset surge; occasional loads use 60% of surge. The methodology requires appliance-specific realistic startup scenarios and inverter surge-duration validation. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:50), [CALCULATION_METHODOLOGY.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/CALCULATION_METHODOLOGY.md:290)
8. **Inverter sizing is not kVA/kW compatibility-safe.** It treats a 25%-raised surge as inverter capacity and rounds to 500 W, but does not calculate apparent power or verify kVA/kW PF/specifications. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:52)
9. **Battery voltage is displayed as an input but unused.** The value is state only and has no effect on battery Ah/kWh or compatibility. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:34)
10. **No input validation in the calculation engine.** `read()` can restore malformed localStorage values, and quantities/watts/hours rely on UI coercion rather than central validated domain rules. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:21), [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:128)
11. **Saved projects preserve only summary fields, not original appliance inputs or methodology.** [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:62), [BOREX_SRS.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_SRS.md:426)
12. **LocalStorage is not durable or secure account storage.** It is device-local, can be modified, has no ownership enforcement, and is not synchronized. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:21)
13. **The entire app is in one component.** UI, state, persistence, and formulas are tightly coupled, making unit testing and safe change difficult. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:29)

## 7. Calculation methodology assessment

### Connected load

Confirmed partial support: the code correctly implements total rated power as wattage multiplied by quantity. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:48)

Risk: it has no centralized validation and no clear distinction between connected, simultaneous, and user-selected operating loads.

### Daily energy

Confirmed partial support: daily energy uses watts x quantity x hours / 1000. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:49)

Engineering risk: the model applies one duration to `Day`, `Night`, or `Both` rather than separate approved durations.

### Daytime/nighttime energy

Confirmed partial implementation: both sums are derived from period. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:54)

Confirmed defect: `Both` does not retain separate day/night quantities; if interpreted as full usage in both periods, the sum can exceed daily energy.

### Simultaneous load

The critical/occasional UI is a coarse classification, not an explicitly approved operating-profile demand factor. It is therefore not a defensible simultaneous-load implementation. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:50)

### Starting/surge load

The preset surge multipliers are hardcoded. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:10)

The methodology requires appliance-specific starting multipliers and realistic startup scenarios. The current 60% factor for occasional loads and 100% critical surge factor are unapproved assumptions.

### Power factor

Missing. No power-factor field exists in the appliance model and no apparent-power calculation is performed. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:5)

### Inverter efficiency

Missing. The fixed 25% inverter sizing margin is not inverter efficiency. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:52)

The methodology requires derating, efficiency, apparent power, real power, and surge-duration specifications. [CALCULATION_METHODOLOGY.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/CALCULATION_METHODOLOGY.md:314)

### System losses

Missing as approved documented parameters. The fixed 25% margin and 0.8 battery factor are arbitrary UI assumptions, not a complete loss model.

### Lithium battery sizing

Missing. The current output is a kWh number derived from night energy and backup ratio, but it is not voltage-aware and does not apply the required methodology or validate usable capacity, BMS, or discharge current. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:56)

### Solar panel sizing

Missing in full. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:57) uses daily energy rather than the methodology's approved day/recharge model and uses a fixed 550 W panel. It does not use location yield or validate array compatibility.

### Recommended inverter capacity

The current result is a rounded peak-based W value presented as kVA. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:52)

This is potentially misleading because kVA and kW are not interchangeable; the methodology requires both kVA and kW with inverter rated PF/specification.

## 8. Engineering accuracy risks

1. **The user can receive unsafe solar recommendations.** This is the biggest risk because no approved parameter set or compatibility validation exists.
2. **UI labels can imply authority.** Labels such as "Load summary", "Indicative inverter", and "Indicative battery" reduce, but do not eliminate, the risk of misinterpretation.
3. **Preset wattages and surge factors are unverified.** AC, refrigerator, pump, and other values should be traceable to an approved catalogue or manufacturer data.
4. **A universal 5-peak-sun-hour default is not location-aware.** [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:34)
5. **The fixed 25% margin is a double-counting and false-precision risk.** It can coexist with unimplemented efficiency/loss assumptions. [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:131)
6. **Saved values are not reproducible by engineering version.** Reopening a project may show only summary values, not original inputs or assumptions.
7. **No known engineering test vectors exist.** Without independent expected values, current calculations cannot be certified.

## 9. Recommended calculation engine architecture

Implement a standalone TypeScript calculation package on the backend and, only if approved, reuse compiled/shared domain logic for offline basic calculations:

1. `domain/types.ts`: appliance, load, component, calculation parameter, and result models.
2. `validation/`: numeric and cross-field validation.
3. `calculation/load.ts`: connected load, daily energy, day/night energy, and simultaneous load.
4. `calculation/power.ts`: power factor, apparent power, surge scenarios.
5. `calculation/inverter.ts`: continuous and surge sizing.
6. `calculation/battery.ts`: nominal/usable capacity, discharge current, backup duration.
7. `calculation/solar.ts`: yield/PSH sizing and panel quantity.
8. `calculation/compatibility.ts`: inverter/battery/array compatibility.
9. `parameters/`: methodology-versioned, source-traceable defaults.
10. `recommendation/`: orchestrates deterministic stages and alternatives.

The React UI should call a service/API client and never own engineering formulas. Historical results must preserve inputs, outputs, methodology version, assumptions, and warnings.

AI must receive only the validated deterministic result and must not change sizing values.

## 10. Backend and database requirements

The target modular monolith should use the approved NestJS/Prisma/PostgreSQL stack [docs/BOREX_ARCHITECTURE.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_ARCHITECTURE.md:77).

Minimum entities:

- Users and authentication sessions.
- Appliance catalogue entries.
- User-created appliances.
- Calculations and calculation appliance entries.
- Calculation results and methodology versions.
- Solar/recommendation configurations.
- Subscriptions and payment transactions.
- Reports.

Minimum migration and reliability controls:

- Version-controlled migrations.
- User ownership constraints and authorization checks.
- Append-preserving calculation history.
- Backups and migration rollback/recovery planning.
- Centralized server-side input validation.

## 11. Authentication and subscription requirements

Confirmed missing:

- Registration/login.
- Password hashing.
- JWT access/refresh handling.
- Logout/session invalidation.
- Account profile management.
- Backend entitlement enforcement.
- Free/Premium and trial states.
- Paystack initialization and verification.
- Signed, idempotent webhook processing.
- Subscription start/expiry/renewal records.

The frontend premium strip and profile page are presentation only [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:111), [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:144). They must not control entitlement.

## 12. Testing strategy

No tests or test framework are currently configured.

Before implementation approval, add:

### Calculation unit tests

- Connected-load example: 665 W for 10 x 12 W, 3 x 75 W, 1 x 120 W, and 1 x 200 W.
- Single-appliance 120 W for 5 hours = 0.6 kWh.
- Combined day/night equality.
- Validation for negative watts, zero quantity, negative/over-24-hour usage, invalid PF, invalid battery parameters, and invalid panel wattage.
- Apparent power and surge scenarios.
- Inverter kW/kVA selection.
- Lithium nominal/usable capacity and discharge-current checks.
- PV sizing, panel rounding, and incompatibility checks.
- Methodology version preservation.

### Integration/API tests

- Registration/login/logout.
- Protected endpoint authorization.
- Calculation ownership and history isolation.
- Free/Premium entitlement enforcement.
- Payment verification and webhook idempotency.
- Subscription expiry.

### UI tests

- Appliance add/edit/delete.
- Day/night independent input behavior.
- Invalid-input handling.
- Project save/reopen.
- Mobile navigation.
- Restricted Premium views.

### Engineering quality gates

- Independently calculated expected values, not values generated by the implementation itself.
- Boundary and overflow tests.
- Repeated runs produce identical deterministic outputs.
- Compatibility failures are never presented as valid recommendations.

## 13. Recommended implementation sequence

1. Resolve documentation conflicts and approve methodology parameters.
2. Repair the build baseline and add type/test dependencies.
3. Extract and type appliance/load domain models.
4. Implement validated unit-test-known connected-load and energy functions.
5. Add separate daytime/nighttime inputs and test day/night invariants.
6. Implement simultaneous-load and surge scenarios.
7. Implement power factor and inverter sizing.
8. Implement methodology-versioned battery sizing and compatibility.
9. Implement solar-resource/PV/panel sizing and compatibility.
10. Integrate the deterministic engine into the backend.
11. Add PostgreSQL persistence and calculation history.
12. Implement authentication and server-side entitlements.
13. Integrate Paystack and subscription lifecycle.
14. Add panel customization, reports, and AI explanations.
15. Conduct independent engineering review and end-to-end/security testing.

## 14. Risks and dependencies

- Missing mandatory `docs/TECHNICAL_ARCHITECTURE.md`; [docs/BOREX_ARCHITECTURE.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_ARCHITECTURE.md:1) appears to be the available architecture substitute, but this must be confirmed by engineering.
- Document conflict: the SRS describes one daily duration plus usage period [BOREX_SRS.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_SRS.md:267), while the methodology explicitly replaces this with separate daytime and nighttime durations [CALCULATION_METHODOLOGY.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/CALCULATION_METHODOLOGY.md:74).
- Scope conflict requires review: the SRS includes a seven-day Premium trial [BOREX_SRS.md](/home/mavlon/Downloads/borex-solaris-vscode/docs/BOREX_SRS.md:204), while the supplied Phase 1 scope in this task does not mention a trial.
- Engineering defaults are missing or null in the methodology. Production defaults must not be invented.
- Location-specific solar resource data is not available.
- Product catalogue wattages, power factors, and surge multipliers are not approved or manufacturer-sourced.
- Battery/inverter/PV specifications are not modeled.
- No backend deployment or database environment exists in this workspace.
- No payment credentials or test environment are present.

## 15. Final readiness assessment

**Production build:** FAIL due to missing React type dependencies and the strict TypeScript cascade that follows.

**Code quality:** The UI prototype is coherent and mobile-responsive, but production logic is concentrated in [src/App.tsx](/home/mavlon/Downloads/borex-solaris-vscode/src/App.tsx:1).

**Engineering readiness:** Not ready. The current sizing logic is an indicative prototype and must not be presented as approved engineering output.

**Phase 1 feature readiness:** Not ready. Core account, entitlement, persistence, calculation history, premium, payment, reports, and backend requirements are absent.

**Foundation suitability:** Suitable only as a visual/prototype foundation for a clean refactor. It is not suitable for feature expansion without first separating engineering logic, defining approved parameters, and establishing a backend/test foundation.
