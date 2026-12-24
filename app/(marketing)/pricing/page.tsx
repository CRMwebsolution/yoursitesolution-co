import { Suspense } from "react";
import type { Metadata } from "next";
import { CtaBanner } from "@/components/cta-banner";
import { PageHero } from "@/components/page-hero";
import { WebsiteConfigurator } from "@/components/website-configurator";
import { EXACT_HOSTING_NOTICE } from "@/config/website-configurator";
import "./pricing-configurator.css";

export const metadata: Metadata = {
  alternates: { canonical: "/pricing" },
  title: "Website Pricing Configurator",
  description:
    "Build an estimated price for your custom small-business website across five guided steps, with pay-in-full, monthly, and quarterly options.",
};

function ConfiguratorFallback() {
  return (
    <div className="shell">
      <div className="cfg-panel">
        <h3>Loading website configurator…</h3>
        <p>Preparing your pricing options.</p>
      </div>
    </div>
  );
}

export default function PricingPage() {
  return (
    <main id="main-content">
      <PageHero
        eyebrow="Website pricing"
        title={
          <>
            Build a website around <em>what you need.</em>
          </>
        }
        description="Choose the type of website, select the features that make sense for your business, and see an estimated price as you go. No account required."
        aside={
          <div className="pricing-hero-aside">
            <div className="quote-note">
              <span>STARTING BUILDS</span>
              <strong>$300 / $750</strong>
              <small>
                Single-page or 3–5 page business website. Pay in full, monthly,
                or quarterly.
              </small>
            </div>
          </div>
        }
      />

      <section
        className="section pricing-configurator-section"
        aria-label="Interactive website configurator"
      >
        <Suspense fallback={<ConfiguratorFallback />}>
          <WebsiteConfigurator />
        </Suspense>

        <div className="shell">
          <div className="pricing-hosting-strip">
            <p>{EXACT_HOSTING_NOTICE}</p>
          </div>
        </div>
      </section>

      <section className="section faq-section">
        <div className="shell faq-grid">
          <div>
            <p className="eyebrow">Details worth knowing</p>
            <h2>No fine-print maze.</h2>
          </div>
          <div className="faq-list">
            <details>
              <summary>Are there ongoing hosting or service costs?</summary>
              <p>
                {EXACT_HOSTING_NOTICE} Editable dashboards, optional website care
                plans, and analytics and campaign tracking have clear monthly
                rates shown in your estimate above.
              </p>
            </details>
            <details>
              <summary>How do scheduled payments work?</summary>
              <p>
                Scheduled build payments cost 20% more than paying upfront and
                end after twelve months (12 monthly payments or 4 quarterly
                payments). Ongoing services such as dashboards, care plans, or
                analytics continue separately when applicable.
              </p>
            </details>
            <details>
              <summary>Who owns the domain?</summary>
              <p>
                If you buy the domain, you own it. If I buy and manage it, I
                maintain it as part of the service. If Your Site Solution ever
                stops operating, I transfer any domain I bought for you.
              </p>
            </details>
            <details>
              <summary>What access do I receive?</summary>
              <p>
                After payment in full or the first scheduled payment, you receive
                your DNS setup and any business-facing admin dashboard
                credentials included with the project, plus a walkthrough.
                Infrastructure and source-code access are not included.
              </p>
            </details>
            <details>
              <summary>Can I buy the source code?</summary>
              <p>
                Yes. Source code is available for ten times the normal build
                price. If Your Site Solution stops operating, active customers
                receive the source code for their sites without that charge.
              </p>
            </details>
            <details>
              <summary>What happens if a scheduled payment is missed?</summary>
              <p>
                You receive warnings and a chance to catch up. After two
                consecutive missed payments, paid services may be paused. After a
                third, there is a 30-day recovery window before project data may
                be removed.
              </p>
            </details>
          </div>
        </div>
      </section>

      <CtaBanner
        eyebrow="Need an exact number?"
        title="Send your project request."
        text="Share the scope, timing, and anything unusual. Cody will respond personally within twelve hours."
      />
    </main>
  );
}
