# Borex - External Approvals and Owner Actions

## Google OAuth

- **Need:** Google OAuth client ID and secret have been created, but credentials must be supplied through Render environment variables.
- **Where:** Google Cloud Console and Render.
- **Required values:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`.
- **Exact callback:** `https://<render-api-host>/api/v1/auth/google/callback`
- **Authorized origin:** `https://<render-web-host>`
- **Can Borex function without it:** Yes with email/password, but Google sign-in remains unavailable.
- **Blocks public launch:** Yes for the Google sign-in feature, but not the rest of the application.
- **Consent/domain:** Configure Google consent screen, app verification, and domain as applicable.

## Paystack

- **Need:** Paystack test API credentials for test transactions.
- **Where:** Paystack dashboard and Render.
- **Required values:** `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`, `PAYSTACK_CALLBACK_URL`.
- **Optional:** `PAYSTACK_WEBHOOK_SECRET` if a separate design is used; the implementation also supports the Paystack secret as the webhook-signing secret.
- **Callback:** `https://<render-api-host>/api/v1/subscriptions/payments/callback`
- **Webhook:** Register `https://<render-api-host>/api/v1/subscriptions/payments/webhook`
- **Can function without it:** Trials and free features work, but paid upgrades do not.
- **Blocks production billing:** Yes.
- **Live mode:** Do not enable until account verification and live credentials are complete.

## Email

- **Need:** Resend credentials and sender-domain verification.
- **Where:** Resend dashboard and Render environment.
- **Required values:** `RESEND_API_KEY`, `EMAIL_FROM`, `PASSWORD_RESET_URL`.
- **Features:** Account email verification, password resets, and password-change notifications.
- **Missing:** Production credentials and sender-domain DNS verification.
- **Blocks email delivery:** Yes until the values and verified sender domain are configured.
- **Blocks core account access:** No; existing registration and login contracts remain available.

## Legal

Draft privacy, terms, and billing documents exist in the application.

- **Need:** Account owner's review and approval.
- **Missing:** Legal entity, business identity, support address, retention policy, approved refund commitment, and jurisdiction.
- **Blocks public launch:** Yes until legal documents are approved.

## Engineering

- **Need:** Authoritative manufacturer datasheets and engineering reviewer approval.
- **Missing:** Exact component specifications, compatibility matrices, surge limits, MPPT limits, solar-resource approval, and loss-methodology approval.
- **Blocks production recommendations:** Yes.
- **Software state:** Safeguards remain enabled and provisional data is not production eligible.

## Infrastructure

- **Need:** Render account, PostgreSQL database, frontend/backend domains, and HTTPS.
- **Need:** Production secrets and backup policy.
- **Need:** Google, Paystack, and email external configuration.
- **Missing:** Deployed URLs and owner authorization.
- **Blocks public launch:** Yes.
