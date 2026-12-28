# BOREX SOLARIS
## System Architecture Document

**Version:** 1.0  
**Status:** Draft for Engineering Approval  
**Architecture Style:** Modular Monolith  
**Deployment Model:** Client-Server  
**Primary Platform:** Android  
**Secondary Platform:** Web

---

# 1. Architecture Overview

Borex Solaris will use a modular monolithic architecture.

The application will consist of three primary layers:

1. Frontend application.
2. Backend application.
3. Database.

External integrations will provide payment processing and AI-generated explanations.

The frontend will handle user interaction and presentation. The backend will own business logic, authentication, subscription enforcement, calculations, and data persistence.

The database will provide persistent storage.

## 1.1 High-Level Architecture

```mermaid
flowchart TD
    U[User]
    F[React + TypeScript Frontend]
    C[Capacitor Android Runtime]
    API[NestJS REST API]

    AUTH[Authentication Module]
    LOAD[Appliance and Load Module]
    CALC[Engineering Calculation Engine]
    SOLAR[Solar Recommendation Module]
    AI[AI Explanation Service]
    PAY[Payment and Subscription Module]
    REPORT[Report Generation Module]
    HISTORY[Calculation History Module]

    DB[(PostgreSQL)]
    PS[Paystack]
    LLM[External AI Provider]

    U --> F
    F --> C
    F --> API

    API --> AUTH
    API --> LOAD
    API --> CALC
    API --> SOLAR
    API --> PAY
    API --> REPORT
    API --> HISTORY

    SOLAR --> CALC
    SOLAR --> AI
    AI --> LLM

    AUTH --> DB
    LOAD --> DB
    CALC --> DB
    SOLAR --> DB
    PAY --> DB
    REPORT --> DB
    HISTORY --> DB

    PAY <--> PS
```

---

# 2. Frontend Architecture

## 2.1 Technology

- React.
- TypeScript.
- Vite.
- Capacitor.
- CSS and reusable design tokens.

The frontend will use a feature-based structure.

## 2.2 Frontend Responsibilities

The frontend shall:

- Display the approved Borex Solaris interface.
- Handle registration and login forms.
- Display the appliance catalogue.
- Manage appliance input interactions.
- Display load calculation results.
- Display Premium features.
- Initiate subscription payments.
- Display subscription status.
- Display calculation history.
- Display solar recommendations.
- Display reports.
- Handle loading, error, and offline states.

The frontend shall not independently determine subscription entitlements or be trusted as the source of engineering calculations.

## 2.3 Feature-Based Structure

```text
apps/web/src/
├── assets/
├── components/
│   ├── ui/
│   └── layout/
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── load-calculator/
│   ├── load-analysis/
│   ├── solar-recommendations/
│   ├── reports/
│   ├── subscriptions/
│   ├── installation-guide/
│   └── profile/
├── hooks/
├── lib/
├── services/
├── styles/
├── types/
├── App.tsx
└── main.tsx
```

Each feature should contain its own components, types, and feature-specific logic where appropriate.

Shared components belong in `components/`.

API communication should be centralized in `services/` or feature-specific service modules.

## 2.4 Frontend State Management

Use local React state for isolated component interactions.

Use shared application state only where multiple features genuinely need the same data, such as:

- Authenticated user.
- Subscription entitlement.
- Current calculation.
- Application settings.

Avoid introducing a large state-management library before the application needs it.

## 2.5 API Communication

All backend requests shall pass through a centralized API client.

The API client shall handle:

- API base URL configuration.
- Authentication headers.
- Request timeouts.
- Standardized response handling.
- Error normalization.
- Refresh-token handling.
- Unauthorized-session handling.

The API URL must come from environment configuration rather than being hardcoded.

---

# 3. Backend Architecture

## 3.1 Technology

- NestJS.
- TypeScript.
- Prisma ORM.
- PostgreSQL.
- REST API.

The backend shall follow modular architecture with clear separation of responsibilities.

## 3.2 Backend Responsibilities

The backend shall own:

- Authentication and authorization.
- User management.
- Appliance catalogue management.
- Calculation validation.
- Engineering calculations.
- Solar recommendations.
- AI explanation orchestration.
- Subscription management.
- Paystack payment verification.
- Report generation.
- Calculation history.
- Database operations.

## 3.3 Backend Directory Structure

```text
apps/api/src/
├── auth/
├── users/
├── appliances/
├── calculations/
├── recommendations/
├── reports/
├── subscriptions/
├── payments/
├── common/
└── config/
```

Recommended responsibilities:

| Module | Responsibility |
|---|---|
| auth | Registration, login, tokens, authorization |
| users | User profiles and account information |
| appliances | Appliance catalogue and user-defined appliances |
| calculations | Load calculations and calculation history |
| recommendations | Solar system sizing and AI explanations |
| reports | PDF and shareable report generation |
| subscriptions | Free/Premium entitlements and expiry |
| payments | Paystack integration and verification |
| common | Shared guards, filters, pipes and utilities |
| config | Environment and application configuration |

---

# 4. Engineering Calculation Architecture

This is one of the most important components of Borex.

The engineering calculation engine shall be isolated from HTTP controllers, database access, and AI provider integrations.

## 4.1 Calculation Engine Responsibilities

The engine shall:

- Validate engineering input data.
- Calculate connected load.
- Calculate energy consumption.
- Calculate day/night energy requirements.
- Estimate simultaneous load.
- Estimate surge requirements.
- Determine inverter sizing.
- Determine battery capacity.
- Estimate solar array capacity.
- Estimate panel quantity.
- Estimate backup duration.
- Return structured engineering results.

## 4.2 Calculation Flow

```mermaid
flowchart TD
    A[User Appliance Inputs]
    B[Input Validation]
    C[Normalize Units and Values]
    D[Calculate Connected Load]
    E[Calculate Energy Consumption]
    F[Calculate Day/Night Demand]
    G[Determine Surge Requirements]
    H[Calculate Inverter Capacity]
    I[Calculate Battery Capacity]
    J[Calculate Solar Array]
    K[Validate System Configuration]
    L[Return Engineering Results]
    M[Generate AI Explanation]

    A --> B --> C --> D --> E --> F --> G
    G --> H --> I --> J --> K --> L
    L --> M
```

## 4.3 Separation of Responsibilities

The calculation engine shall be a deterministic module.

Given the same validated inputs and calculation-methodology version, it should return the same engineering outputs.

AI shall only receive structured engineering results and their assumptions.

AI must not:

- Change inverter capacity.
- Change battery capacity.
- Change panel quantity.
- Override engineering constraints.
- Invent technical specifications.

If the AI provider is unavailable, the engineering results must still be returned.

## 4.4 Versioning

Every calculation shall identify the methodology version used.

For example:

```text
methodologyVersion: "1.0.0"
```

This allows Borex to improve calculation logic without silently changing historical results.

---

# 5. Solar Recommendation Architecture

The recommendation module will orchestrate the calculation engine and AI explanation service.

Its responsibilities are:

1. Receive validated load requirements.
2. Retrieve applicable calculation parameters.
3. Call the engineering calculation engine.
4. Validate the proposed configuration.
5. Generate alternative configurations where requested.
6. Send structured results to the AI explanation service.
7. Return the complete recommendation response.

## 5.1 Recommendation Response Structure

A recommendation response should contain:

```json
{
  "methodologyVersion": "1.0.0",
  "load": {
    "connectedLoadW": 0,
    "dailyEnergyKwh": 0,
    "daytimeEnergyKwh": 0,
    "nighttimeEnergyKwh": 0
  },
  "inverter": {
    "recommendedCapacityKva": 0,
    "recommendedCapacityKw": 0
  },
  "battery": {
    "chemistry": "LITHIUM",
    "nominalCapacityKwh": 0,
    "usableCapacityKwh": 0
  },
  "solarArray": {
    "capacityKwp": 0,
    "panelWattage": 0,
    "panelCount": 0
  },
  "backup": {
    "estimatedHours": 0
  },
  "assumptions": [],
  "warnings": [],
  "explanation": null
}
```

The zero values above are placeholders, not valid engineering recommendations.

The actual response must contain calculated values.

## 5.2 AI Explanation Service

The AI explanation service shall:

- Receive validated calculation outputs.
- Explain the recommended configuration.
- Explain important assumptions.
- Identify limitations and warnings.
- Use understandable language.
- Return structured explanation content.

The service must not be required for successful engineering calculations.

---

# 6. Authentication and Authorization Architecture

Authentication will use JWT-based access and refresh-token handling.

## 6.1 Authentication Flow

1. User submits login credentials.
2. Backend validates credentials.
3. Backend issues authentication tokens.
4. Frontend stores tokens using appropriate secure storage.
5. Frontend includes the access token in protected API requests.
6. Backend validates the token.
7. Expired access tokens are refreshed through the approved refresh flow.
8. Logout invalidates the refresh session.

For Android, secure native storage should be used for sensitive tokens.

## 6.2 Authorization

The backend shall enforce access control.

Example:

```text
FREE USER
├── Authentication
├── Appliance Catalogue
├── Load Calculator
├── Basic Load Summary
└── Calculation History

PREMIUM USER
├── All Free Features
├── Advanced Load Analysis
├── Solar Recommendations
├── Customization
├── Reports
└── Installation Guidance
```

The frontend may hide restricted features, but this is only a presentation decision.

The backend must independently verify entitlement before executing restricted operations.

---

# 7. Payment Architecture

Paystack shall handle subscription payment processing.

The backend shall remain the authority for payment verification and subscription activation.

## 7.1 Payment Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Borex Backend
    participant P as Paystack
    participant D as Database

    U->>F: Select Premium
    F->>B: Initialize payment
    B->>P: Create transaction
    P-->>B: Authorization URL and reference
    B-->>F: Return payment details
    F->>P: Open payment checkout
    P-->>F: Checkout result
    P->>B: Payment webhook
    B->>P: Verify transaction
    P-->>B: Verified transaction
    B->>D: Record payment and activate subscription
    B-->>F: Updated subscription status
```

## 7.2 Payment Security

- Paystack secret keys shall remain on the backend.
- Payment references shall be unique.
- Webhook signatures shall be validated.
- Payment events shall be processed idempotently.
- Subscription activation shall occur only after verification.
- Repeated payment notifications shall not duplicate subscription periods.
- Failed transactions shall not grant Premium access.

The frontend must not activate Premium merely because the user returns from checkout successfully.

---

# 8. Database Architecture

PostgreSQL shall be the primary persistent data store.

Prisma shall provide typed database access and migration management.

The database shall contain:

- User accounts.
- Appliance catalogue.
- User-created appliances.
- Calculations.
- Calculation appliance entries.
- Calculation results.
- Recommendations.
- Subscriptions.
- Payment transactions.
- Reports.

## 8.1 Data Ownership

Every user-owned record shall have a clear relationship to its owner.

The backend must enforce ownership checks when retrieving, updating, or deleting records.

## 8.2 Historical Integrity

Saved calculations must preserve:

- Original inputs.
- Calculated outputs.
- Methodology version.
- Relevant calculation assumptions.
- Creation timestamp.

Old calculations must not silently change when calculation logic is updated.

---

# 9. API Architecture

The backend shall expose versioned REST endpoints.

Base path:

```text
/api/v1
```

Initial endpoint groups:

| Module | Endpoint examples |
|---|---|
| Authentication | `/auth/register`, `/auth/login`, `/auth/refresh` |
| Users | `/users/me` |
| Appliances | `/appliances` |
| Calculations | `/calculations` |
| Recommendations | `/recommendations` |
| Reports | `/reports` |
| Subscriptions | `/subscriptions/me` |
| Payments | `/payments/initialize`, `/payments/verify` |

HTTP methods shall follow standard REST conventions.

Sensitive endpoints shall require authentication and appropriate authorization.

All incoming data shall be validated using DTOs and server-side validation.

API responses shall use consistent error structures.

---

# 10. Deployment Architecture

The initial production deployment will use Render.

## 10.1 Deployment Components

| Component | Deployment |
|---|---|
| Frontend | Static web deployment |
| Backend | Render web service |
| Database | Render PostgreSQL |
| AI integration | External AI provider |
| Payment processing | Paystack |

## 10.2 Environment Configuration

Backend environment variables shall include:

```env
NODE_ENV=production
PORT=
DATABASE_URL=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
PAYSTACK_SECRET_KEY=
PAYSTACK_PUBLIC_KEY=
PAYSTACK_WEBHOOK_SECRET=
AI_PROVIDER_API_KEY=
FRONTEND_URL=
```

Frontend environment configuration shall include:

```env
VITE_API_BASE_URL=
```

Actual credentials must never be committed to GitHub.

Production and development environments must use separate credentials and database configurations.

## 10.3 Database Management

- Use version-controlled Prisma migrations.
- Back up production data.
- Test migrations before production execution.
- Avoid destructive production migrations without a backup and recovery plan.
- Use health checks for deployed services.

---

# 11. Testing Architecture

Testing shall be implemented at multiple levels.

## Unit Tests

Test individual calculation functions, validators, and business rules.

## Integration Tests

Test communication between NestJS modules and PostgreSQL.

## API Tests

Test authentication, authorization, calculations, payments, and subscription entitlements.

## End-to-End Tests

Test complete user journeys.

## Mobile Tests

Test the installed Capacitor Android application on physical devices.

The calculation engine must have dedicated engineering test cases with known expected results.

Payment integration must be tested using Paystack test credentials before production activation.

---

# 12. Engineering Standards

1. Keep business logic out of controllers.
2. Keep engineering calculations independent of AI.
3. Keep payment verification on the backend.
4. Enforce subscription access server-side.
5. Use strict TypeScript settings.
6. Validate all external inputs.
7. Use database migrations.
8. Avoid duplicated calculation logic.
9. Version calculation methodologies.
10. Write tests for critical business logic.
11. Use environment variables for secrets.
12. Keep frontend and backend API contracts consistent.
13. Preserve the approved visual design.
14. Do not introduce unapproved product features.

---

# 13. Future Scalability

The initial modular monolith should be sufficient for Borex Solaris.

The architecture should allow future expansion into:

- Inverter monitoring.
- Installer management.
- Advanced site assessment.
- Equipment catalogue expansion.
- Advanced solar analytics.
- Additional payment and AI providers.

These capabilities must not complicate the initial implementation.

**Architecture principle:** Build a reliable modular monolith first. Introduce distributed services only when actual scaling or operational requirements justify them.