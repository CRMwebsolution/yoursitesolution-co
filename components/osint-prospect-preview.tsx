"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MessageSquareText,
  Send,
  ShieldCheck,
  Sparkles,
  Truck,
  Wrench,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import {
  type DecodedPreviewPayload,
  getProjectScopeOptions,
} from "@/lib/osint-preview";

type OsintProspectPreviewProps = {
  payload: DecodedPreviewPayload;
};

export function OsintProspectPreview({ payload }: OsintProspectPreviewProps) {
  const isJobMode = Boolean(payload.jt || payload.tr === "service_admin");
  const showTrailerCard =
    payload.f === "both" || payload.f === "3mtr_trailer" || !isJobMode;

  const scopeOptions = getProjectScopeOptions(payload.tr);
  const [projectType, setProjectType] = useState<string>(scopeOptions[0]);
  const [timeline, setTimeline] = useState<string>("Within 30 Days");
  const [propertyTown, setPropertyTown] = useState<string>(
    `${payload.c}, NC`,
  );
  const [demoSubmitted, setDemoSubmitted] = useState<boolean>(false);

  const initialHourly = payload.w ? Math.round(payload.w / 2080) : 21;
  const [hourlyRate, setHourlyRate] = useState<number>(
    Math.min(35, Math.max(16, initialHourly)),
  );

  const annualBase = hourlyRate * 2080;
  const loadedPayroll = Math.round(annualBase * 1.18);
  const monthlyLoadedPayroll = Math.round(loadedPayroll / 12);

  const rawDuties =
    payload.du && payload.du.length > 0
      ? payload.du
      : [
          "24/7 Inquiry Capture & Instant Email Alerts",
          "Automated Scheduling & Calendar Updates",
          "Accepted-Job Invoice Creation Without Double Entry",
          "Structured Lead Follow-Up & Customer Confirmations",
        ];

  const duties = rawDuties.map((duty) =>
    duty.replace(
      /24\/7 AI Phone & Missed-Call Triage/gi,
      "24/7 Inquiry Capture & Instant Email Alerts",
    ),
  );

  return (
    <>
      <div className="prospect-ribbon">
        <div className="shell prospect-ribbon-inner">
          <span className="prospect-ribbon-tag">
            <Sparkles size={14} aria-hidden="true" />
            Custom Interactive Concept
          </span>
          <span>
            Prepared for <strong>{payload.n}</strong> ({payload.c},{" "}
            {payload.co} County, NC) by{" "}
            <strong>
              {siteConfig.name} &middot; {siteConfig.location}
            </strong>
          </span>
        </div>
      </div>

      {isJobMode ? (
        <section className="prospect-hero">
          <div className="blueprint-grid" aria-hidden="true" />
          <div className="shell">
            <p className="eyebrow eyebrow-light">
              Back-office automation vs. repetitive admin overhead
            </p>
            <h1>
              Take repetitive handoffs off your{" "}
              <em>{payload.jt || "Office & Dispatch"}</em> desk in {payload.c}.
            </h1>
            <p className="prospect-lede">
              Before spending weeks recruiting and training for manual data
              entry, see how Eastern NC businesses automate intake replies,
              accepted-job invoices, and calendar updates 24/7.
            </p>

            <div className="prospect-job-grid" style={{ marginTop: "2.25rem" }}>
              <div className="prospect-panel">
                <p className="prospect-panel-kicker">
                  Workflows mapped from your role
                </p>
                <ul className="prospect-duty-list">
                  {duties.map((duty) => (
                    <li key={duty} className="prospect-duty-item">
                      <CheckCircle2 aria-hidden="true" />
                      <div>
                        <strong>{duty}</strong>
                        <span>
                          Runs 24/7 including evenings, weekends, and jobsite
                          hours — with instant email routing (optional SMS
                          notifications available on an upgraded tier).
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="prospect-slider-box">
                  <div className="prospect-slider-top">
                    <span>Local Hourly Wage Benchmark</span>
                    <strong>${hourlyRate}/hr</strong>
                  </div>
                  <input
                    type="range"
                    min={16}
                    max={35}
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(Number(e.target.value))}
                    aria-label="Adjust local hourly wage benchmark"
                  />
                  <div className="prospect-slider-scale">
                    <span>$16/hr ($33k base)</span>
                    <span>$25/hr ($52k base)</span>
                    <span>$35/hr ($72k base)</span>
                  </div>
                </div>
              </div>

              <div className="prospect-panel prospect-panel-featured">
                <div>
                  <p className="prospect-panel-kicker">
                    Annual payroll vs. project-quoted automation
                  </p>
                  <div className="prospect-compare-stack">
                    <div className="prospect-compare-card">
                      <div className="prospect-compare-label">
                        Full-Time Admin Payroll (Base + ~18% Taxes/Overhead)
                      </div>
                      <div className="prospect-compare-amount">
                        ${loadedPayroll.toLocaleString("en-US")}/yr
                      </div>
                      <div className="prospect-compare-sub">
                        ~${monthlyLoadedPayroll.toLocaleString("en-US")}/month
                        ongoing &middot; 40 hrs/wk &middot; recruiting &amp;
                        turnover lag
                      </div>
                    </div>

                    <div className="prospect-compare-card prospect-compare-card-highlight">
                      <div className="prospect-compare-label">
                        {siteConfig.name} Custom Automation
                      </div>
                      <div className="prospect-compare-amount">
                        One flat project quote
                      </div>
                      <div className="prospect-compare-sub">
                        Quoted by the project, never by the hour &middot; 168
                        hrs/wk (24/7) &middot; Instant email confirmations &amp;
                        workflow routing (optional SMS tier available for a
                        higher fee)
                      </div>
                    </div>
                  </div>
                </div>

                <div className="prospect-cta-actions">
                  <Link className="button" href="/contact">
                    Scope your workflow <ArrowRight aria-hidden="true" />
                  </Link>
                  <a
                    className="button button-outline"
                    href={`sms:${siteConfig.phoneHref}`}
                  >
                    <MessageSquareText aria-hidden="true" />
                    Text Cody {siteConfig.phoneDisplay}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="prospect-hero">
          <div className="blueprint-grid" aria-hidden="true" />
          <div className="shell prospect-hero-grid">
            <div>
              <p className="eyebrow eyebrow-light">
                <ShieldCheck aria-hidden="true" />
                {payload.co} County Contractor Concept &middot; {payload.c}, NC
              </p>
              <h1>
                {payload.n} <em>online estimate front door.</em>
              </h1>
              <p className="prospect-lede">
                Built so {payload.c} and {payload.co} County property owners can
                request a project estimate in under 60 seconds — firing an
                instant email brief to you and an immediate email confirmation
                to the customer while you are on the jobsite.
              </p>

              <div className="prospect-pillars">
                <div className="prospect-pillar">
                  <Clock aria-hidden="true" />
                  <h2>60-Second Intake</h2>
                  <p>
                    Collects scope, town, and target timeline cleanly on mobile
                    or desktop before you call back.
                  </p>
                </div>
                <div className="prospect-pillar">
                  <Mail aria-hidden="true" />
                  <h2>Instant Email Alerts</h2>
                  <p>
                    Emails you and the homeowner right away. Optional SMS alerts
                    are available for a higher fee.
                  </p>
                </div>
                <div className="prospect-pillar">
                  <Wrench aria-hidden="true" />
                  <h2>Review Preview First</h2>
                  <p>
                    For basic websites, you review the completed preview before
                    making your first payment.
                  </p>
                </div>
              </div>

              <div className="prospect-cta-actions">
                <Link className="button" href="/free-demo">
                  Claim this direction <ArrowRight aria-hidden="true" />
                </Link>
                <a
                  className="text-link text-link-light"
                  href={`sms:${siteConfig.phoneHref}`}
                >
                  Or text Cody at {siteConfig.phoneDisplay}{" "}
                  <ArrowRight aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="prospect-widget-card">
              <div className="prospect-widget-head">
                <span>Interactive Homeowner Estimate Demo</span>
                <Wrench aria-hidden="true" />
              </div>

              {demoSubmitted ? (
                <div className="prospect-demo-result">
                  <div className="prospect-demo-badge">
                    <CheckCircle2 aria-hidden="true" />
                    Instant Owner + Customer Email Sent!
                  </div>
                  <p>
                    In production, <strong>{payload.n}</strong> immediately
                    receives a structured email lead sheet (
                    <strong>{projectType}</strong> &middot;{" "}
                    <strong>{timeline}</strong> &middot;{" "}
                    <strong>{propertyTown}</strong>) while the homeowner gets an
                    instant branded email confirmation with next steps.
                  </p>
                  <p className="prospect-sms-note">
                    Prefer text alerts too? Optional SMS notifications can be
                    added on an upgraded higher-fee tier.
                  </p>
                  <button
                    type="button"
                    onClick={() => setDemoSubmitted(false)}
                    className="prospect-reset-btn"
                  >
                    Test Another Estimate
                  </button>
                </div>
              ) : (
                <form
                  className="prospect-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setDemoSubmitted(true);
                  }}
                >
                  <div className="prospect-field">
                    <label htmlFor="prospect-scope">Project Scope</label>
                    <select
                      id="prospect-scope"
                      value={projectType}
                      onChange={(e) => setProjectType(e.target.value)}
                    >
                      {scopeOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="prospect-field">
                    <label htmlFor="prospect-timeline">Target Timeline</label>
                    <select
                      id="prospect-timeline"
                      value={timeline}
                      onChange={(e) => setTimeline(e.target.value)}
                    >
                      <option value="Ready Now / Urgent">
                        Ready Now / Urgent
                      </option>
                      <option value="Within 30 Days">Within 30 Days</option>
                      <option value="Planning Next Quarter">
                        Planning Next Quarter
                      </option>
                    </select>
                  </div>

                  <div className="prospect-field">
                    <label htmlFor="prospect-town">Property Town</label>
                    <input
                      id="prospect-town"
                      type="text"
                      value={propertyTown}
                      onChange={(e) => setPropertyTown(e.target.value)}
                    />
                  </div>

                  <button type="submit" className="button prospect-submit">
                    <Send aria-hidden="true" />
                    Test 60-Second Quote Flow
                  </button>
                </form>
              )}

              <p className="prospect-widget-note">
                Sample interactive flow prepared specifically for{" "}
                <strong>{payload.n}</strong>. Built locally in Newport, NC —
                personal response {siteConfig.responseTime}.
              </p>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="shell">
          <div className="section-heading">
            <p className="eyebrow">Straightforward numbers</p>
            <h2>
              Built in Newport, NC with <span>clear upfront pricing.</span>
            </h2>
            <p>
              You talk directly to Cody — the person building your website or
              workflow. Review the completed preview first on basic website
              builds, then pay once or spread payments across 12 months.
            </p>
          </div>

          <div className="prospect-rates-grid">
            <article className="prospect-rate-card">
              <h3>{siteConfig.pricing.singlePage.name}</h3>
              <div className="prospect-rate-price">
                ${siteConfig.pricing.singlePage.price}{" "}
                <span>pay in full</span>
              </div>
              <div className="prospect-rate-meta">
                Or ${siteConfig.pricing.singlePage.monthly}/mo &times; 12
                &middot; ${siteConfig.pricing.singlePage.quarterly}/qtr &times;
                4
              </div>
              <p>
                {siteConfig.pricing.singlePage.description} Includes custom
                design, mobile-ready layout, basic SEO setup, and instant email
                inquiry notifications.
              </p>
            </article>

            <article className="prospect-rate-card prospect-rate-card-featured">
              <h3>{siteConfig.pricing.basic.name}</h3>
              <div className="prospect-rate-price">
                ${siteConfig.pricing.basic.price} <span>pay in full</span>
              </div>
              <div className="prospect-rate-meta">
                Or ${siteConfig.pricing.basic.monthly}/mo &times; 12 &middot; $
                {siteConfig.pricing.basic.quarterly}/qtr &times; 4
              </div>
              <p>
                {siteConfig.pricing.basic.description} Includes domain setup,
                Google Business Profile guidance, two revision rounds, and 30
                days of post-launch support.
              </p>
            </article>

            <article className="prospect-rate-card">
              <h3>Custom Automations &amp; Upgrades</h3>
              <div className="prospect-rate-price">
                Project <span>flat quote</span>
              </div>
              <div className="prospect-rate-meta">
                Optional care plan: ${siteConfig.pricing.care.monthly}/mo
              </div>
              <p>
                Automated form replies, invoice generation, calendar updates,
                photo-quote intake, or upgraded SMS notifications — scoped
                around the exact job before work starts.
              </p>
            </article>
          </div>

          {showTrailerCard ? (
            <div className="prospect-trailer-banner">
              <div className="prospect-trailer-copy">
                <span className="prospect-trailer-kicker">
                  <Truck aria-hidden="true" />
                  Local Jobsite Capacity &middot; 3M Trailer Rental
                </span>
                <h3>
                  Need overflow dump, utility, or car trailer capacity near{" "}
                  {payload.c}?
                </h3>
                <p>
                  Our driveway-safe dump, utility, and car trailers protect
                  residential concrete and pavers while skipping municipal
                  street-dumpster permits. Self-serve smart-lock pickup serving
                  Carteret, Craven, Onslow, and Jones Counties — with same-day
                  pickup, depending on availability.
                </p>
              </div>
              <a
                className="button button-dark"
                href="https://3mtr.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                Check 3mtr.com Availability{" "}
                <ExternalLink aria-hidden="true" />
              </a>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
