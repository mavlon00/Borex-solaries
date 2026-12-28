# BOREX SOLARIS
## Software Requirements Specification (SRS)

**Document status:** Draft for Engineering Approval  
**Version:** 1.0  
**Product:** Borex Solaris  
**Platform:** Android-first mobile application with a web-compatible frontend  
**Currency:** Nigerian Naira (₦)

---

# 1. Introduction

## 1.1 Purpose

This document defines the functional and non-functional requirements for Borex Solaris.

It establishes what the system must do, how users will interact with it, and the technical constraints that must guide implementation.

It will serve as the primary reference for frontend development, backend development, database implementation, testing, and deployment.

## 1.2 Product Scope

Borex Solaris is a solar energy calculation and recommendation platform designed to help users estimate electrical loads and determine suitable solar power system configurations.

The application will provide:

- Appliance-based load calculation.
- Daily energy consumption estimates.
- Advanced electrical load analysis.
- Solar system recommendations.
- Customizable system configurations.
- Downloadable and shareable reports.
- User accounts and calculation history.
- Free and Premium subscription plans.

The application will prioritize Nigerian residential and small-business use cases.

## 1.3 Intended Users

1. Homeowners evaluating solar power requirements.
2. Individuals planning to purchase solar equipment.
3. Solar technicians and installers.
4. Electrical engineering students and professionals.
5. Small businesses estimating their energy requirements.

## 1.4 Definitions

| Term | Meaning |
|---|---|
| W | Watts |
| kW | Kilowatts |
| Wh | Watt-hours |
| kWh | Kilowatt-hours |
| kVA | Kilovolt-amperes |
| kWp | Kilowatt-peak |
| PF | Power factor |
| DoD | Depth of discharge |
| BMS | Battery management system |
| PV | Photovoltaic |
| SOC | State of charge |

---

# 2. System Overview

## 2.1 Application Architecture

Borex Solaris will use a client-server architecture.

The mobile application will communicate with a centralized backend through authenticated REST APIs.

The backend will manage:

- User authentication.
- Appliance catalogues.
- Calculation processing.
- Solar recommendations.
- Calculation history.
- Subscription entitlements.
- Payment verification.
- Report generation.

The database will persist user information, appliance records, calculation results, and subscription information.

## 2.2 Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript |
| Build tool | Vite |
| Mobile runtime | Capacitor |
| Backend | NestJS + TypeScript |
| API | REST |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT with secure refresh-token handling |
| Payments | Paystack |
| Hosting | Render |
| Version control | GitHub |

The application will use a modular monolithic backend. Microservices are not required for the initial release.

---

# 3. User Roles and Subscription Plans

## 3.1 User Roles

### Guest
A guest can access the onboarding and authentication screens.

Guests cannot access account-specific calculation history or Premium features.

### Registered Free User
A registered Free user can access the standard load calculator and basic load summaries.

### Premium User
A Premium user has access to all Free features and the additional engineering analysis, solar recommendations, customization, and reporting tools.

### Administrator
Administrative capabilities are not part of the initial user-facing release. However, the architecture should allow future administrative management of appliance catalogues and subscription support.

## 3.2 Free Plan

The Free plan must provide:

1. User registration and login.
2. Appliance selection from a built-in catalogue.
3. Manual appliance creation.
4. Editable suggested appliance wattages.
5. Multiple appliance entries.
6. Quantity selection.
7. Wattage entry.
8. Daily usage duration.
9. Usage-period selection:
   - Daytime.
   - Nighttime.
   - Both.
10. Appliance editing and deletion.
11. Automatic total connected-load calculation.
12. Estimated daily energy consumption.
13. Estimated simultaneous load.
14. Basic load summary.
15. Saved calculation history.

## 3.3 Premium Plan

**Subscription price: ₦5,000 per month.**

Premium includes all Free features, plus:

### Advanced Load Analysis

- Realistic load calculation.
- Daytime energy breakdown.
- Nighttime energy breakdown.
- Estimated daily energy consumption.
- Starting and surge-load analysis.
- Power-factor consideration.
- Inverter efficiency.
- System-loss consideration.
- Recommended system capacity.

### AI Solar System Recommendation

- Recommended inverter capacity in kVA and kW.
- Recommended lithium battery capacity in kWh.
- Recommended solar panel capacity in kWp.
- Recommended panel quantity.
- Estimated backup duration.
- Estimated solar generation.
- Recommended system configuration.
- Explanation of the recommended configuration.

### System Customization

Users must be able to:

- Select preferred solar panel wattage.
- Specify battery type.
- Specify battery capacity.
- Adjust supported system parameters.
- Recalculate the recommendation.
- Compare alternative configurations.

### Professional Reports

- Generate PDF reports.
- Generate shareable reports or images.
- Include Borex Solaris branding.
- Include appliance breakdown.
- Include load analysis.
- Include recommended system specifications.

### Additional Tools

- Installation guidance.
- Solar system information.
- Basic technical explanations.

## 3.4 Subscription Rules

1. Premium access requires an active subscription or an applicable trial entitlement.
2. The monthly subscription price is ₦5,000.
3. The previously agreed seven-day Premium trial should be supported.
4. Premium access must be activated only after successful payment verification or valid trial activation.
5. Subscription expiry must be tracked.
6. Expired subscriptions must lose Premium access.
7. Users must be able to renew or upgrade.
8. Subscription status must be validated by the backend.
9. The frontend must never be the authority for granting Premium access.

---

# 4. Functional Requirements

## 4.1 Authentication Module

**FR-AUTH-001:** The system shall allow users to create an account.

**FR-AUTH-002:** Registration shall collect the required user information, including name, email address, and password.

**FR-AUTH-003:** The system shall validate registration inputs.

**FR-AUTH-004:** The system shall prevent duplicate accounts using an existing email address.

**FR-AUTH-005:** The system shall allow registered users to log in.

**FR-AUTH-006:** Passwords shall be securely hashed before storage.

**FR-AUTH-007:** The system shall issue authenticated access credentials after successful login.

**FR-AUTH-008:** The system shall support secure token refresh and logout.

**FR-AUTH-009:** Protected endpoints shall reject unauthenticated requests.

**FR-AUTH-010:** Users shall be able to access and manage their account profiles.

## 4.2 Appliance Catalogue Module

**FR-APP-001:** The system shall provide a built-in appliance catalogue.

**FR-APP-002:** Appliances shall be grouped into understandable categories.

**FR-APP-003:** Each catalogue appliance shall have a suggested default wattage.

**FR-APP-004:** Users shall be able to edit the suggested wattage before adding an appliance.

**FR-APP-005:** Users shall be able to manually add appliances that are not present in the catalogue.

**FR-APP-006:** Manually created appliances shall require a name and wattage.

**FR-APP-007:** The system shall validate appliance quantities and wattage values.

**FR-APP-008:** User-specific wattage changes shall not modify the global appliance catalogue.

## 4.3 Load Calculator Module

**FR-LOAD-001:** Users shall be able to add multiple appliances to a calculation.

**FR-LOAD-002:** Each appliance entry shall contain:

- Appliance name.
- Quantity.
- Unit wattage.
- Daily usage duration.
- Usage period.

**FR-LOAD-003:** Users shall be able to edit appliance entries.

**FR-LOAD-004:** Users shall be able to delete appliance entries.

**FR-LOAD-005:** The system shall automatically calculate the connected load.

**FR-LOAD-006:** The system shall estimate daily energy consumption in kWh.

**FR-LOAD-007:** The system shall calculate daytime and nighttime energy estimates.

**FR-LOAD-008:** The system shall calculate estimated simultaneous load using the defined calculation methodology.

**FR-LOAD-009:** The system shall display a basic load summary.

**FR-LOAD-010:** The system shall recalculate results whenever appliance inputs change.

**FR-LOAD-011:** Users shall be able to save calculations to their accounts.

**FR-LOAD-012:** Users shall be able to view their saved calculations.

**FR-LOAD-013:** Users shall be able to reopen a saved calculation.

**FR-LOAD-014:** The system shall associate saved calculations with their respective owners.

## 4.4 Advanced Load Analysis Module

This module is restricted to Premium users.

**FR-ANALYSIS-001:** The system shall calculate realistic load requirements using the approved engineering methodology.

**FR-ANALYSIS-002:** The system shall separate daytime and nighttime energy requirements.

**FR-ANALYSIS-003:** The system shall account for power factor where applicable.

**FR-ANALYSIS-004:** The system shall account for inverter efficiency.

**FR-ANALYSIS-005:** The system shall account for applicable system losses.

**FR-ANALYSIS-006:** The system shall estimate starting and surge-load requirements.

**FR-ANALYSIS-007:** The system shall recommend an appropriate inverter capacity.

**FR-ANALYSIS-008:** The system shall clearly display assumptions used in its calculations.

**FR-ANALYSIS-009:** The system shall reject invalid or incomplete calculation inputs.

## 4.5 Solar Recommendation Module

This module is restricted to Premium users.

**FR-SOLAR-001:** The system shall generate solar recommendations using a deterministic engineering calculation engine.

**FR-SOLAR-002:** The recommendation engine shall determine the required inverter capacity.

**FR-SOLAR-003:** The engine shall estimate the required battery capacity.

**FR-SOLAR-004:** The engine shall estimate the required solar panel capacity.

**FR-SOLAR-005:** The engine shall calculate the recommended number of solar panels.

**FR-SOLAR-006:** The engine shall estimate available solar generation using defined solar resource assumptions.

**FR-SOLAR-007:** The engine shall estimate battery backup duration.

**FR-SOLAR-008:** The engine shall generate a complete recommended system configuration.

**FR-SOLAR-009:** The engine shall explain the assumptions and limitations behind its recommendations.

**FR-SOLAR-010:** The system shall prioritize lithium battery configurations.

**FR-SOLAR-011:** The system shall support alternative configurations where appropriate.

**FR-SOLAR-012:** The system shall identify when the available input data is insufficient for a reliable recommendation.

### AI Explanation Requirements

**FR-AI-001:** AI shall explain engineering results generated by the deterministic calculation engine.

**FR-AI-002:** AI shall not independently determine or override inverter, battery, or panel sizing.

**FR-AI-003:** AI explanations shall use the calculation results and assumptions supplied by the backend.

**FR-AI-004:** AI shall not invent equipment specifications, solar generation figures, or performance guarantees.

**FR-AI-005:** If AI explanation generation fails, the engineering calculation results shall remain available.

**FR-AI-006:** AI-generated explanations shall be clearly distinguishable from calculated engineering results.

## 4.6 Customization Module

**FR-CUSTOM-001:** Premium users shall be able to select preferred panel wattage.

**FR-CUSTOM-002:** The system shall support panel wattage options such as 550W, 620W, and 650W.

**FR-CUSTOM-003:** Users shall be able to specify supported battery types and capacities.

**FR-CUSTOM-004:** Users shall be able to adjust supported calculation parameters.

**FR-CUSTOM-005:** The system shall recalculate recommendations after customization.

**FR-CUSTOM-006:** The system shall support alternative configuration comparisons.

**FR-CUSTOM-007:** The system shall identify incompatible or technically unsuitable configurations.

## 4.7 Reports Module

This module is restricted to Premium users.

**FR-REPORT-001:** The system shall generate PDF reports.

**FR-REPORT-002:** Reports shall contain Borex Solaris branding.

**FR-REPORT-003:** Reports shall include the user's load breakdown.

**FR-REPORT-004:** Reports shall include engineering analysis results.

**FR-REPORT-005:** Reports shall include recommended solar system specifications.

**FR-REPORT-006:** Reports shall include relevant calculation assumptions.

**FR-REPORT-007:** Users shall be able to share generated reports.

**FR-REPORT-008:** Reports shall be generated from validated calculation results.

## 4.8 Payment and Subscription Module

**FR-PAY-001:** The system shall integrate with Paystack.

**FR-PAY-002:** Users shall be able to initiate Premium subscription payments.

**FR-PAY-003:** The backend shall initialize payment transactions.

**FR-PAY-004:** The system shall verify payment transactions using Paystack's verification mechanisms.

**FR-PAY-005:** The system shall validate Paystack webhook signatures.

**FR-PAY-006:** The system shall activate Premium access only after successful payment verification.

**FR-PAY-007:** The system shall record payment references and transaction statuses.

**FR-PAY-008:** The system shall prevent duplicate subscription activation from repeated webhook events.

**FR-PAY-009:** The system shall track subscription start and expiry dates.

**FR-PAY-010:** The system shall detect expired subscriptions.

**FR-PAY-011:** Users shall be able to view their subscription status.

**FR-PAY-012:** Users shall be able to renew their subscriptions.

**FR-PAY-013:** Payment failures shall not grant Premium access.

**FR-PAY-014:** Payment secrets shall remain exclusively on the backend.

## 4.9 Calculation History Module

**FR-HISTORY-001:** The system shall save calculations against the authenticated user's account.

**FR-HISTORY-002:** Each saved calculation shall preserve its input values.

**FR-HISTORY-003:** Each saved calculation shall preserve its calculated outputs.

**FR-HISTORY-004:** The system shall record calculation creation and update timestamps.

**FR-HISTORY-005:** Users shall only access their own calculation history.

**FR-HISTORY-006:** Users shall be able to reopen saved calculations.

**FR-HISTORY-007:** Reopening an old calculation shall not silently replace its original results with new calculations.

**FR-HISTORY-008:** If a calculation is recalculated using a newer methodology, the system should preserve the original version or clearly identify the updated result.

## 4.10 Profile and Account Module

**FR-PROFILE-001:** Users shall be able to view their profile information.

**FR-PROFILE-002:** Users shall be able to update supported profile information.

**FR-PROFILE-003:** Users shall be able to view their current subscription plan.

**FR-PROFILE-004:** Users shall be able to view subscription expiry information.

**FR-PROFILE-005:** Users shall be able to log out securely.

---

# 5. Business Rules

1. All calculations must use validated numerical inputs.
2. Appliance quantity must be greater than zero.
3. Appliance wattage must be greater than zero.
4. Usage duration must be between zero and 24 hours per day.
5. Usage periods must be explicitly defined.
6. Total connected load must be expressed in watts.
7. Energy consumption must be expressed in kWh.
8. The calculation engine must use consistent units.
9. Solar recommendations must be generated by the engineering calculation engine.
10. AI must not override calculated engineering outputs.
11. Premium access must be validated on the backend.
12. Payment confirmation must be verified before Premium activation.
13. A user must never access another user's private calculations.
14. Historical calculations must preserve their original inputs and results.
15. All recommendation outputs must expose their important assumptions.

---

# 6. Non-Functional Requirements

## 6.1 Performance

**NFR-PERF-001:** Basic load calculations should complete within one second under normal operating conditions.

**NFR-PERF-002:** API responses should be optimized for mobile networks.

**NFR-PERF-003:** The application shall avoid unnecessary backend requests.

**NFR-PERF-004:** The interface shall remain responsive during calculations.

**NFR-PERF-005:** AI explanation generation shall not block access to already calculated engineering results.

## 6.2 Security

**NFR-SEC-001:** All production API communication shall use HTTPS.

**NFR-SEC-002:** Passwords shall be securely hashed.

**NFR-SEC-003:** Access tokens and refresh tokens shall be handled securely.

**NFR-SEC-004:** Authorization shall be enforced on the backend.

**NFR-SEC-005:** Payment secrets shall never be embedded in the frontend or mobile application.

**NFR-SEC-006:** User inputs shall be validated and sanitized.

**NFR-SEC-007:** Sensitive operations shall be protected against unauthorized access.

**NFR-SEC-008:** Payment webhooks shall be authenticated and processed idempotently.

## 6.3 Reliability

**NFR-REL-001:** The system shall preserve saved calculations across sessions.

**NFR-REL-002:** Failed payment verification shall not activate Premium access.

**NFR-REL-003:** AI service failures shall not prevent deterministic calculations.

**NFR-REL-004:** Database operations shall preserve data consistency.

**NFR-REL-005:** Production database backups shall be supported.

## 6.4 Usability

**NFR-UX-001:** The application shall be mobile-first.

**NFR-UX-002:** Navigation shall be simple and consistent.

**NFR-UX-003:** Calculation results shall be understandable to non-engineers.

**NFR-UX-004:** Engineering units shall be clearly displayed.

**NFR-UX-005:** Errors shall provide useful explanations.

**NFR-UX-006:** The approved liquid-glass visual design shall be preserved.

**NFR-UX-007:** The interface shall maintain the approved Borex Solaris visual identity.

## 6.5 Maintainability

**NFR-MAINT-001:** Frontend and backend code shall be organized by feature and responsibility.

**NFR-MAINT-002:** The backend shall use modular architecture.

**NFR-MAINT-003:** The calculation engine shall be isolated from controllers and presentation logic.

**NFR-MAINT-004:** API contracts shall be documented.

**NFR-MAINT-005:** Database changes shall use version-controlled migrations.

**NFR-MAINT-006:** Critical business logic shall have automated tests.

**NFR-MAINT-007:** Application secrets shall be managed through environment variables.

---

# 7. System Constraints and Exclusions

The initial release shall not include:

- 3D roof visualization.
- 3D ground-mount or carport visualization.
- AI roof or site assessment.
- Real-time inverter monitoring.
- Installer marketplace.
- CRM.
- Inventory or stock management.
- Quotation and invoicing.
- Advanced savings and ROI analysis.
- Multi-installer dashboard.
- Automated lead generation.
- Advanced AI chatbot.

These features are reserved for future product phases.

---

# 8. External System Integrations

## 8.1 Paystack

Paystack shall provide payment processing for Premium subscriptions.

The backend shall own payment initialization, verification, webhook processing, and subscription activation.

## 8.2 AI Provider

An AI provider shall be integrated for explanation generation.

The provider shall receive structured calculation results and relevant assumptions rather than independently calculating system sizes.

The AI integration must be replaceable without rewriting the core engineering calculation engine.

## 8.3 Database

PostgreSQL shall persist application data.

Prisma shall manage database access and schema migrations.

---

# 9. Data Requirements

The system must maintain records for the following major entities:

1. Users.
2. Appliance catalogue entries.
3. User-created appliances.
4. Calculations.
5. Calculation appliance entries.
6. Calculation results.
7. Recommendation configurations.
8. Subscription records.
9. Payment transactions.
10. Generated reports.

Each user-owned record must have an appropriate ownership relationship.

Calculation records should preserve the calculation methodology version used to produce their results.

The detailed relational model will be defined in `DATABASE_DESIGN.md`.

---

# 10. Testing and Acceptance Criteria

The initial release shall not be considered complete until the following conditions are met.

## 10.1 Authentication Tests

- A user can register successfully.
- A user can log in successfully.
- Invalid credentials are rejected.
- Duplicate registration is rejected.
- Protected endpoints reject unauthenticated users.

## 10.2 Load Calculator Tests

- A user can select an appliance from the catalogue.
- A user can edit its suggested wattage.
- A user can manually add an appliance.
- A user can add multiple appliances.
- A user can edit and delete appliance entries.
- Connected load updates correctly.
- Daily energy estimates update correctly.
- Daytime and nighttime usage are handled correctly.
- Invalid values are rejected.

## 10.3 Premium Feature Tests

- Free users cannot access restricted Premium endpoints.
- Premium users can access advanced load analysis.
- Recommendations are generated by the engineering calculation engine.
- Customization produces updated calculations.
- AI explanations do not override numerical results.
- AI service failure does not break engineering calculations.

## 10.4 Payment Tests

- Paystack payment initialization works.
- Successful payments are verified.
- Invalid payment references are rejected.
- Invalid webhook signatures are rejected.
- Duplicate webhook events do not create duplicate activations.
- Subscription expiry removes Premium access.
- Payment failures do not activate Premium.

## 10.5 History and Reports Tests

- Users can save calculations.
- Users can retrieve their saved calculations.
- Users cannot access another user's history.
- Original calculation results remain preserved.
- Premium users can generate reports.
- Reports contain the correct calculation data.

## 10.6 Deployment Tests

- Production frontend connects to the deployed backend.
- Backend connects to the production database.
- Database migrations execute successfully.
- Environment variables are configured correctly.
- Authentication works on a physical Android device.
- Payment verification works in the appropriate Paystack test environment before live activation.
- The production APK can be installed and tested successfully.

---

# 11. Engineering Decisions

The following decisions are confirmed:

| Decision | Selected approach |
|---|---|
| Appliance input | Built-in catalogue + manual entry |
| Default wattages | Editable suggestions |
| Recommendation engine | Deterministic calculations + AI explanations |
| Payment provider | Paystack |
| Calculation history | Saved user history