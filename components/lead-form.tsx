"use client";

import { useCallback, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { siteConfig } from "@/config/site";
import {
  calculateWebsiteEstimate,
  formatCurrency,
} from "@/lib/website-estimator";
import {
  clearLeadFormDraft,
  detachStoredEstimateFromForms,
  getLeadFormDraftSnapshot,
  getServerEstimateSnapshot,
  getServerLeadFormDraftSnapshot,
  getStoredEstimateSnapshot,
  selectionFromState,
  subscribeToEstimateStorage,
  subscribeToLeadFormDraft,
  toSubmissionEstimate,
  updateLeadFormDraftField,
} from "@/lib/website-estimate-storage";
import "./lead-estimate.css";

type LeadFormProps = {
  type?: "contact" | "demo";
};

const PAYMENT_LABELS = {
  full: "Pay in full",
  monthly: "Monthly (12 mo)",
  quarterly: "Quarterly (4 qtr)",
} as const;

export function LeadForm({ type = "contact" }: LeadFormProps) {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">(
    "idle",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const subscribeDraft = useCallback(
    (listener: () => void) => subscribeToLeadFormDraft(type, listener),
    [type],
  );
  const getDraftSnapshot = useCallback(
    () => getLeadFormDraftSnapshot(type),
    [type],
  );

  const draft = useSyncExternalStore(
    subscribeDraft,
    getDraftSnapshot,
    getServerLeadFormDraftSnapshot,
  );

  const storedEnvelope = useSyncExternalStore(
    subscribeToEstimateStorage,
    getStoredEstimateSnapshot,
    getServerEstimateSnapshot,
  );

  const attachedState =
    storedEnvelope?.state.attachedToForms && storedEnvelope.state.category
      ? storedEnvelope.state
      : null;

  const attachedEstimate = attachedState
    ? calculateWebsiteEstimate(selectionFromState(attachedState))
    : null;

  const pricingHref = `/pricing?return=${type}`;

  function fieldValue(name: string, fallback = ""): string {
    return draft[name] ?? fallback;
  }

  function handleFieldChange(name: string, value: string) {
    updateLeadFormDraftField(type, name, value);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setErrorMessage(null);

    const form = event.currentTarget;
    const payload: Record<string, unknown> = Object.fromEntries(
      new FormData(form).entries(),
    );

    if (attachedState) {
      payload.website_estimate = toSubmissionEstimate(
        attachedState,
        type === "demo" ? "free_demo" : "contact",
      );
    }

    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, form_type: type }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error || "Submission failed");
      }

      clearLeadFormDraft(type);
      if (attachedState) {
        detachStoredEstimateFromForms();
      }
      form.reset();
      setStatus("success");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : null);
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="form-success" id="lead-form" role="status">
        <CheckCircle2 aria-hidden="true" />
        <h2>Message sent.</h2>
        <p>
          Thanks for the details. Cody will personally respond{" "}
          {siteConfig.responseTime}.
        </p>
        <button
          className="text-link"
          type="button"
          onClick={() => setStatus("idle")}
        >
          Send another message
        </button>
      </div>
    );
  }

  const isDemo = type === "demo";

  return (
    <form className="lead-form" id="lead-form" onSubmit={handleSubmit}>
      <input type="hidden" name="source" value="yoursitesolution.com" />
      <div className="honeypot" aria-hidden="true">
        <label htmlFor={`${type}-company-site`}>Leave this field empty</label>
        <input
          id={`${type}-company-site`}
          name="company_site"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {attachedState && attachedEstimate ? (
        <div
          className="lead-estimate-card"
          aria-label="Attached website estimate summary"
        >
          <div className="lead-estimate-card-head">
            <div>
              <p className="lead-estimate-card-eyebrow">
                Configured website estimate · {attachedState.reference}
              </p>
              <h3>
                {attachedEstimate.category?.name ?? "Website"} —{" "}
                {attachedEstimate.sizeLabel}
                {attachedEstimate.extraPages > 0
                  ? ` + ${attachedEstimate.extraPages} extra ${attachedEstimate.extraPages === 1 ? "page" : "pages"}`
                  : ""}
              </h3>
            </div>
            <div className="lead-estimate-card-actions">
              <Link className="lead-estimate-action" href={pricingHref}>
                <Pencil aria-hidden="true" />
                Edit estimate
              </Link>
              <button
                type="button"
                className="lead-estimate-action is-remove"
                onClick={() => detachStoredEstimateFromForms()}
              >
                <Trash2 aria-hidden="true" />
                Remove
              </button>
            </div>
          </div>

          <div className="lead-estimate-metrics">
            <div className="is-upfront">
              <span>
                Due upfront (
                {attachedEstimate.paymentSchedule === "full"
                  ? attachedEstimate.monthlyRecurringTotal > 0
                    ? "build + 1st mo"
                    : "pay in full"
                  : attachedEstimate.paymentSchedule === "monthly"
                    ? "1st month"
                    : "1st quarter"}
                )
              </span>
              <strong>
                {formatCurrency(attachedEstimate.dueUpfront)}
                {attachedEstimate.customQuoteFeatures.length > 0 ? "+" : ""}
              </strong>
            </div>
            <div>
              <span>One-time build</span>
              <strong>
                {formatCurrency(attachedEstimate.buildTotal)}
                {attachedEstimate.customQuoteFeatures.length > 0 ? "+" : ""}
              </strong>
            </div>
            <div>
              <span>Ongoing services</span>
              <strong>
                {formatCurrency(attachedEstimate.monthlyRecurringTotal)}/mo
              </strong>
            </div>
          </div>

          <p className="lead-estimate-meta">
            Plan: {PAYMENT_LABELS[attachedEstimate.paymentSchedule]} ·
            12-month combined total (not due all at once):{" "}
            <strong>
              {formatCurrency(attachedEstimate.selectedFirstYearTotal)}
              {attachedEstimate.customQuoteFeatures.length > 0 ? "+" : ""}
            </strong>
            .{" "}
            {attachedEstimate.features.length > 0
              ? `Features (${attachedEstimate.features.length}): ${attachedEstimate.features.map((f) => f.name).join(", ")}.`
              : "Base package with no additional paid features selected."}{" "}
            Contact form:{" "}
            {attachedEstimate.contactForm ? "included" : "not requested"}.
            {attachedEstimate.carePlan ? " Optional care plan included." : ""}
          </p>

          {attachedEstimate.customQuoteFeatures.length > 0 ? (
            <p className="lead-estimate-custom-note">
              Custom quote required (excluded from total):{" "}
              {attachedEstimate.customQuoteFeatures
                .map((feature) => feature.name)
                .join(", ")}
              .
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="form-grid">
        <label>
          Your name <span aria-hidden="true">*</span>
          <input
            name="name"
            type="text"
            autoComplete="name"
            required
            value={fieldValue("name")}
            onChange={(event) => handleFieldChange("name", event.target.value)}
          />
        </label>
        <label>
          Business name <span aria-hidden="true">*</span>
          <input
            name="business_name"
            type="text"
            autoComplete="organization"
            required
            value={fieldValue("business_name")}
            onChange={(event) =>
              handleFieldChange("business_name", event.target.value)
            }
          />
        </label>
        <label>
          Email <span aria-hidden="true">*</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            value={fieldValue("email")}
            onChange={(event) => handleFieldChange("email", event.target.value)}
          />
        </label>
        <label>
          Phone
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            value={fieldValue("phone")}
            onChange={(event) => handleFieldChange("phone", event.target.value)}
          />
        </label>
        <label>
          Best way to reach you
          <select
            name="preferred_contact"
            value={fieldValue("preferred_contact", "text")}
            onChange={(event) =>
              handleFieldChange("preferred_contact", event.target.value)
            }
          >
            <option value="text">Text</option>
            <option value="email">Email</option>
            <option value="phone">Phone call</option>
          </select>
        </label>
        <label>
          Current website
          <input
            name="current_website"
            type="url"
            placeholder="https://"
            value={fieldValue("current_website")}
            onChange={(event) =>
              handleFieldChange("current_website", event.target.value)
            }
          />
        </label>
      </div>

      {isDemo ? (
        <>
          <label>
            What does the business do? <span aria-hidden="true">*</span>
            <textarea
              name="business_summary"
              rows={4}
              required
              placeholder="What you offer, who you serve, and where you work."
              value={fieldValue("business_summary")}
              onChange={(event) =>
                handleFieldChange("business_summary", event.target.value)
              }
            />
          </label>
          <div className="form-grid">
            <label>
              Who is the website for?
              <input
                name="target_customer"
                type="text"
                value={fieldValue("target_customer")}
                onChange={(event) =>
                  handleFieldChange("target_customer", event.target.value)
                }
              />
            </label>
            <label>
              What should visitors do?
              <input
                name="primary_action"
                type="text"
                placeholder="Call, send a service request, book…"
                value={fieldValue("primary_action")}
                onChange={(event) =>
                  handleFieldChange("primary_action", event.target.value)
                }
              />
            </label>
          </div>
          <label>
            Pages or features you need
            <textarea
              name="features"
              rows={3}
              value={fieldValue("features")}
              onChange={(event) =>
                handleFieldChange("features", event.target.value)
              }
            />
          </label>
          <label>
            Style, colors, or existing brand assets
            <textarea
              name="style_assets"
              rows={3}
              value={fieldValue("style_assets")}
              onChange={(event) =>
                handleFieldChange("style_assets", event.target.value)
              }
            />
          </label>
        </>
      ) : (
        <>
          <div className="form-grid">
            <label>
              Rough budget
              <select
                name="budget"
                value={fieldValue("budget", "not-sure")}
                onChange={(event) =>
                  handleFieldChange("budget", event.target.value)
                }
              >
                <option value="300-749">$300–$749</option>
                <option value="750-1499">$750–$1,499</option>
                <option value="1500-2999">$1,500–$2,999</option>
                <option value="3000-plus">$3,000+</option>
                <option value="not-sure">Not sure yet</option>
              </select>
            </label>
            <label>
              Ideal timing
              <input
                name="timeline"
                type="text"
                placeholder="A date or general timeframe"
                value={fieldValue("timeline")}
                onChange={(event) =>
                  handleFieldChange("timeline", event.target.value)
                }
              />
            </label>
          </div>
          <label>
            Tell me what you need <span aria-hidden="true">*</span>
            <textarea
              name="details"
              rows={6}
              required
              placeholder="A new site, a rebuild, a repetitive task that needs automating—start wherever makes sense."
              value={fieldValue("details")}
              onChange={(event) =>
                handleFieldChange("details", event.target.value)
              }
            />
          </label>
        </>
      )}

      <div className="form-submit-row">
        <button className="button" type="submit" disabled={status === "sending"}>
          {status === "sending"
            ? "Sending…"
            : isDemo
              ? "Request a demo"
              : "Send the details"}
          <ArrowRight aria-hidden="true" />
        </button>
        <p>
          You will get an automatic confirmation now. Cody follows up personally{" "}
          {siteConfig.responseTime}.
        </p>
      </div>

      {status === "error" ? (
        <p className="form-error" role="alert">
          {errorMessage
            ? `${errorMessage} `
            : "The form did not go through. "}
          Text {siteConfig.phoneDisplay} or email{" "}
          <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>.
        </p>
      ) : null}
    </form>
  );
}
