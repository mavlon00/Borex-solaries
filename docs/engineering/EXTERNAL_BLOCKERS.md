# Borex Solaris - External Blocker Register

## 1. Authoritative engineering data

- **Requirement:** Exact datasheets and approved specifications for candidate components.
- **Blocked by:** Datasheet/model verification and human engineering review.
- **Evidence:** Phase 4 verification report and current catalogue statuses.
- **Missing:** Approved revisions, surge duration, derating, operating voltage ranges, MPPT ranges, and fuse limits.
- **Required from:** Named engineering reviewer and component manufacturers.
- **Independent software work:** Catalogue, validation, compatibility, persistence, and eligibility gates continue to function.
- **Disabled:** Production eligibility recommendations.

## 2. Solar resource approval

- **Requirement:** Approved live solar-resource provider and fallback contract.
- **Blocked by:** Live provider availability and engineering approval.
- **Evidence:** Provider implementation and unavailable-state tests.
- **Missing:** Approved provider record, fallback decision, and loss-boundary approval.
- **Required from:** Engineering reviewer/provider owner.
- **Independent software work:** Cache, timeout, retry, validation, health, and unavailable behavior are implemented.
- **Disabled:** Verified solar yield recommendations.

## 3. Staging infrastructure

- **Requirement:** Isolated staging database, backend/frontend environments, HTTPS, and real smoke testing.
- **Blocked by:** Infrastructure credentials and hosts unavailable in the workspace.
- **Missing:** Staging URLs, secrets, database backup destination, and deploy workflow credentials.
- **Required from:** Platform owner.
- **Independent software work:** Environment validation and health endpoints exist.
- **Disabled:** Public staging deployment and real external smoke test.

## 4. Android device testing

- **Requirement:** Install and exercise login, projects, calculations, navigation, persistence, and backend communication.
- **Blocked by:** The connected device reports `unauthorized` and no confirmed emulator is running.
- **Missing:** Device authorization or an available emulator.
- **Required from:** Device owner/user.
- **Independent software work:** Capacitor project and APK build validation continue.
- **Disabled:** On-device acceptance testing.

## 5. Backup restore privilege

- **Requirement:** Restore the PostgreSQL backup into a separate test database.
- **Blocked by:** The current database role is denied permission to create a database.
- **Missing:** A database role with `CREATEDB` or separate infrastructure-administrator credentials.
- **Required from:** Database/platform administrator.
- **Independent software work:** Migration and backup tooling have been verified; backup archive creation could not complete against the Prisma URL containing the `schema` query parameter.
- **Disabled:** Restore acceptance test.
