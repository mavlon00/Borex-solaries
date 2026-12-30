# Cloudflare Pages

The Borex frontend is a static Vite site. Configure the Cloudflare Pages
project with:

- Project name: `borex-solaries`
- Root directory: repository root
- Build command: `npm run build:web`
- Build output directory: `apps/web/dist`
- Build-time variable: `VITE_API_BASE_URL=https://api.borexsolaris.com/api/v1`

In Cloudflare Pages, associate `app.borexsolaris.com` with the existing
production project before creating a DNS record. For a Cloudflare-managed
zone, the Pages custom-domain workflow provisions the CNAME. The existing
production Pages hostname is `borex-solaries.pages.dev`, so the expected
record is `CNAME app -> borex-solaries.pages.dev`. Confirm the Pages project
shows that hostname before adding any manual record.

For the API, add `api.borexsolaris.com` to the existing Render web service,
then create a Cloudflare CNAME named `api` targeting the service's assigned
`onrender.com` hostname (`borex-api.onrender.com` in the current deployment
configuration). Keep the API CNAME DNS-only while Render verifies the domain
and issues its certificate, remove any `AAAA` record for `api`, and set
Cloudflare SSL/TLS mode to Full. Follow Render's instructions before optionally
enabling Cloudflare proxying. Do not delete existing domains or Resend DNS
records.

The root `wrangler.jsonc` records the Pages project name and output directory.
It intentionally contains no credentials.
