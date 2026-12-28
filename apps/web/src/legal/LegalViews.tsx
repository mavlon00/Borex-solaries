export type LegalPage = 'privacy' | 'terms' | 'billing';

export default function LegalViews({ initialPage = 'privacy' }: { initialPage?: LegalPage }) {
  return (
    <main className="legalDocument">
      <p className="eyebrow">OWNER REVIEW REQUIRED</p>
      <h1>Legal information</h1>
      <nav className="legalTabs" aria-label="Legal documents">
        <a href="#privacy">Privacy</a>
        <a href="#terms">Terms</a>
        <a href="#billing">Billing</a>
      </nav>
      <section id="privacy">
        <h2>Privacy Policy — Draft</h2>
        <p>Borex processes account information, refresh sessions, user-owned projects, appliance data, calculation history, subscription data and support information needed to operate the application.</p>
        <p>Authentication data is processed by the application. Google sign-in is used only to authenticate the user and create or access the user's Borex account. Paystack processes subscription payments and must receive the information required to complete a transaction.</p>
        <p>Borex retains account and billing records according to the approved production retention policy. A formal retention period and company data-controller identity require owner review before public launch.</p>
      </section>
      <section id="terms">
        <h2>Terms of Service — Draft</h2>
        <p>Borex provides planning and engineering calculation software. Results are preliminary and do not replace qualified electrical or solar installation engineering, manufacturer limits, or local installation codes.</p>
        <p>Production recommendations remain subject to approved component data and engineering review. Users are responsible for how they use the application's estimates.</p>
      </section>
      <section id="billing">
        <h2>Subscription and Billing Terms — Draft</h2>
        <p>Premium costs ₦5,000 per month. A seven-day free trial may be activated once per eligible account.</p>
        <p>After the trial ends, Premium access requires a successful server-verified Paystack payment. Renewal, cancellation and failed-payment behavior are controlled by the backend subscription state.</p>
        <p>Refund and cancellation commitments require owner approval and must be published before production activation. No legal company address or refund commitment is claimed by this draft.</p>
      </section>
    </main>
  );
}
