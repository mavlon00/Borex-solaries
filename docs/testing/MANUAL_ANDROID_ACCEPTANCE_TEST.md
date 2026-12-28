# Borex Manual Android Acceptance Test

## Prerequisites

- Installed Borex APK.
- Android device authorized over ADB.
- Deployed HTTPS API configured at build time.
- Dedicated test account.
- Paystack test credentials where payment testing is performed.

## Fresh installation

1. Uninstall any previous Borex build.
2. Install the APK.
3. Launch the app.
4. Confirm application label is `Borex`.
5. Confirm launcher icon uses the full Borex wordmark.
6. Confirm no `Borex Solaris` name is shown in public app UI.

## Authentication

1. Register with email/password.
2. Login and logout.
3. Start Google sign-in if configured.
5. Verify existing email/password login remains available.
6. Request a password reset; record provider block if email delivery is deferred.
7. Confirm session restoration after app restart.

## Projects and calculations

1. Add a preset appliance.
2. Add a custom appliance.
3. Edit quantity, wattage, and usage hours.
4. Delete an appliance.
5. Verify connected load and daily energy.
6. Create a project.
7. Restart the app and confirm project persistence.
8. Create a note and confirm persistence.

## Advanced and billing

1. Open advanced sizing.
2. Confirm provisional/unavailable eligibility behavior.
3. Start the seven-day trial.
4. Confirm trial start/end and entitlement.
5. Initialize a Paystack test payment.
6. Complete a test payment.
7. Confirm server-side verification and Premium entitlement.
8. Test a failed payment.
9. Test cancellation and unauthorized Premium access.

## Device behavior

1. Test portrait and landscape navigation.
2. Use the Android back button.
3. Test keyboard entry and dismissal.
4. Test network loss and recovery.
5. Test session expiration.
6. Confirm the app does not expose secrets or localhost API calls.
