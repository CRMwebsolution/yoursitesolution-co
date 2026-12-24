// Authoritative pricing, dependency, category, and /api/lead webhook contract tests.
// Runs completely locally with a mocked webhook fetch — sends zero live network requests or emails.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, "..");

let passed = 0;

function check(label, fn) {
  try {
    fn();
    passed += 1;
  } catch (error) {
    console.error(`FAILED: ${label}`);
    throw error;
  }
}

async function checkAsync(label, fn) {
  try {
    await fn();
    passed += 1;
  } catch (error) {
    console.error(`FAILED: ${label}`);
    throw error;
  }
}

function loadTsModule(relativePath, moduleOverrides = {}, globals = {}) {
  const source = fs.readFileSync(path.join(root, relativePath), "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  vm.runInNewContext(
    transpiled,
    {
      exports: mod.exports,
      module: mod,
      require: (specifier) => {
        if (specifier in moduleOverrides) return moduleOverrides[specifier];
        return require(specifier);
      },
      URL,
      Request,
      Response,
      AbortController,
      AbortSignal,
      TextDecoder,
      Error,
      setTimeout,
      clearTimeout,
      console,
      Intl,
      process: { env: {} },
      ...globals,
    },
    { filename: relativePath },
  );
  return mod.exports;
}

const configMod = loadTsModule("config/website-configurator.ts");
const estimatorMod = loadTsModule("lib/website-estimator.ts", {
  "@/config/website-configurator": configMod,
});
const rateLimitMod = loadTsModule("lib/rate-limit.ts");

const {
  WEBSITE_CONFIGURATOR_CONFIG,
  EXACT_HOSTING_NOTICE,
  VISIBLE_CATEGORIES,
  VISIBLE_FEATURES,
  FEATURE_MAP,
} = configMod;

const {
  calculateWebsiteEstimate,
  getCategoryFeaturePartition,
  getRequiringFeatureNames,
  validateAndRecomputeWebsiteEstimate,
  formatEstimatePlainText,
} = estimatorMod;

// 1. Exact hosting wording & catalog integrity
check("exact hosting notice wording matches prompt verbatim", () => {
  assert.equal(
    EXACT_HOSTING_NOTICE,
    "Standard website hosting is included. Websites requiring unusually high traffic, storage, bandwidth or additional paid services may incur additional hosting costs, which will be discussed beforehand.",
  );
  assert.equal(WEBSITE_CONFIGURATOR_CONFIG.hostingNotice, EXACT_HOSTING_NOTICE);
});

check("all 8 categories exist with non-duplicate deduplicated feature partitions", () => {
  assert.equal(VISIBLE_CATEGORIES.length, 8);
  const allVisibleIds = new Set(VISIBLE_FEATURES.map((f) => f.id));

  for (const cat of VISIBLE_CATEGORIES) {
    const partition = getCategoryFeaturePartition(cat.id);
    const recIds = partition.recommended.map((f) => f.id);
    const extraIds = partition.additionalByGroup.flatMap((g) =>
      g.features.map((f) => f.id),
    );
    const combined = [...recIds, ...extraIds];
    assert.equal(
      new Set(combined).size,
      combined.length,
      `Duplicate feature in category ${cat.id}`,
    );
    assert.equal(
      combined.length,
      allVisibleIds.size,
      `Missing visible features in category ${cat.id}`,
    );
  }
});

check("removed standalone request forms and added $50 photo uploads on contact forms", () => {
  assert.equal(FEATURE_MAP.serviceRequest, undefined);
  assert.equal(FEATURE_MAP.estimates, undefined);
  assert.ok(FEATURE_MAP.contactPhotoUploads);
  assert.equal(FEATURE_MAP.contactPhotoUploads.price, 50);
  assert.equal(FEATURE_MAP.contactPhotoUploads.monthlyPrice ?? 0, 0);
  assert.equal(FEATURE_MAP.contactPhotoUploads.dashboard, undefined);
});

check("every feature has a real-world scenario", () => {
  for (const feature of VISIBLE_FEATURES) {
    assert.ok(
      typeof feature.scenario === "string" && feature.scenario.trim().length > 20,
      `Feature ${feature.id} missing meaningful scenario`,
    );
  }
});

// 2. Quality control pricing calculations
check("QC 1: Single-page website = $300 upfront, $30/mo x 12, $90/qtr x 4", () => {
  const e = calculateWebsiteEstimate({
    category: "information",
    size: "single",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: [],
    carePlan: false,
    paymentSchedule: "full",
    notes: "",
  });
  assert.equal(e.buildTotal, 300);
  assert.equal(e.monthlyBuildPayment, 30);
  assert.equal(e.quarterlyBuildPayment, 90);
  assert.equal(e.scheduledBuildTotal, 360);
  assert.equal(e.monthlyRecurringTotal, 0);
  assert.equal(e.quarterlyRecurringTotal, 0);
  assert.equal(e.firstYearPayInFull, 300);
  assert.equal(e.firstYearScheduled, 360);
});

check("QC 2: Basic business website = $750 upfront, $75/mo x 12, $225/qtr x 4", () => {
  const e = calculateWebsiteEstimate({
    category: "service",
    size: "business",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: [],
    carePlan: false,
    paymentSchedule: "monthly",
    notes: "",
  });
  assert.equal(e.buildTotal, 750);
  assert.equal(e.monthlyBuildPayment, 75);
  assert.equal(e.quarterlyBuildPayment, 225);
  assert.equal(e.scheduledBuildTotal, 900);
  assert.equal(e.monthlyRecurringTotal, 0);
  assert.equal(e.selectedFirstYearTotal, 900);
});

check("QC 3: Business + updateable photo gallery + free member accounts = $1,100 build / $35/mo", () => {
  const e = calculateWebsiteEstimate({
    category: "membership",
    size: "business",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: ["gallery", "members"],
    carePlan: false,
    paymentSchedule: "full",
    notes: "",
  });
  assert.equal(e.buildTotal, 1100);
  assert.equal(e.dashboardLevel, "advanced");
  assert.equal(e.dashboardMonthly, 35);
  assert.equal(e.monthlyRecurringTotal, 35);
  assert.equal(e.quarterlyRecurringTotal, 105);
  assert.deepEqual([...e.autoAddedFeatureIds], ["admin"]);
  assert.equal(e.firstYearPayInFull, 1100 + 12 * 35);
  assert.equal(e.firstYearScheduled, 1320 + 12 * 35);
  assert.equal(e.monthlyCombinedPayment, 110 + 35);
  assert.equal(e.quarterlyCombinedPayment, 330 + 105);
});

check("QC 4: Above + protected video uploads + email marketing integration = $1,500 build / $35/mo", () => {
  const e = calculateWebsiteEstimate({
    category: "membership",
    size: "business",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: ["gallery", "members", "privateVideo", "marketing"],
    carePlan: false,
    paymentSchedule: "full",
    notes: "",
  });
  assert.equal(e.buildTotal, 1500);
  assert.equal(e.dashboardLevel, "advanced");
  assert.equal(e.monthlyRecurringTotal, 35);
  assert.ok(e.autoAddedFeatureIds.includes("admin"));
  assert.ok(e.autoAddedFeatureIds.includes("subscribers"));
});

check("QC 5: Above + paid memberships + multiple levels + billing & reporting = $2,500 build / $35/mo", () => {
  const e = calculateWebsiteEstimate({
    category: "membership",
    size: "business",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: [
      "gallery",
      "members",
      "privateVideo",
      "marketing",
      "paidMembers",
      "tiers",
      "subscriptionReporting",
    ],
    carePlan: false,
    paymentSchedule: "full",
    notes: "",
  });
  assert.equal(e.buildTotal, 2500);
  assert.equal(e.dashboardLevel, "advanced");
  assert.equal(e.monthlyRecurringTotal, 35);
  assert.equal(e.monthlyBuildPayment, 250);
  assert.equal(e.quarterlyBuildPayment, 750);
});

check("QC 6: Analytics combined with an advanced dashboard = $45/month recurring ($135/quarter)", () => {
  const e = calculateWebsiteEstimate({
    category: "membership",
    size: "business",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: ["members", "analytics"],
    carePlan: false,
    paymentSchedule: "full",
    notes: "",
  });
  assert.equal(e.dashboardLevel, "advanced");
  assert.equal(e.dashboardMonthly, 35);
  assert.equal(e.analyticsTracking, true);
  assert.equal(e.analyticsMonthly, 10);
  assert.equal(e.monthlyRecurringTotal, 45);
  assert.equal(e.quarterlyRecurringTotal, 135);
});

check("Analytics + advanced dashboard + optional care plan = $70/month ($210/quarter)", () => {
  const e = calculateWebsiteEstimate({
    category: "membership",
    size: "business",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: ["members", "analytics"],
    carePlan: true,
    paymentSchedule: "monthly",
    notes: "",
  });
  assert.equal(e.monthlyRecurringTotal, 70);
  assert.equal(e.quarterlyRecurringTotal, 210);
});

check("Photo uploads on contact forms adds $50 one-time with $0 monthly", () => {
  const e = calculateWebsiteEstimate({
    category: "service",
    size: "business",
    extraPages: 2,
    contactForm: true,
    selectedFeatureIds: ["contactPhotoUploads"],
    carePlan: false,
    paymentSchedule: "full",
    notes: "",
  });
  assert.equal(e.buildTotal, 750 + 200 + 50);
  assert.equal(e.monthlyRecurringTotal, 0);
  assert.equal(e.dashboardLevel, null);
});

check("Transitive custom-quote dependency resolution excludes unpriced items while pricing prerequisites once", () => {
  const e = calculateWebsiteEstimate({
    category: "store",
    size: "business",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: ["pickupShipping"],
    carePlan: false,
    paymentSchedule: "full",
    notes: "",
  });
  // pickupShipping -> cart -> productCatalog ($150) -> admin ($150)
  assert.equal(e.buildTotal, 750 + 150 + 150);
  assert.equal(e.dashboardLevel, "advanced");
  assert.equal(e.monthlyRecurringTotal, 35);
  assert.deepEqual(
    [...e.customQuoteFeatures.map((f) => f.id)],
    ["cart", "pickupShipping"],
  );
  assert.ok(getRequiringFeatureNames("admin", ["pickupShipping"]).includes("Pickup or shipping options"));
});

check("Plain-text copy output includes exact hosting wording and non-binding notice", () => {
  const text = formatEstimatePlainText(
    {
      category: "service",
      size: "single",
      extraPages: 0,
      contactForm: true,
      selectedFeatureIds: ["contactPhotoUploads"],
      carePlan: false,
      paymentSchedule: "monthly",
      notes: "Need a simple plumber site",
    },
    "YSS-TEST-1234",
  );
  assert.ok(text.includes("YSS-TEST-1234"));
  assert.ok(text.includes(EXACT_HOSTING_NOTICE));
  assert.ok(text.includes("not a binding quote"));
});

// 3. Server-side /api/lead webhook integration tests (using mocked fetch, zero live calls!)
const mockNextResponse = {
  NextResponse: {
    json(body, init = {}) {
      return new Response(JSON.stringify(body), {
        status: init.status ?? 200,
        headers: { "content-type": "application/json" },
      });
    },
  },
};

function createLeadRoute(mockFetch) {
  return loadTsModule(
    "app/api/lead/route.ts",
    {
      "next/server": mockNextResponse,
      "@/lib/rate-limit": rateLimitMod,
      "@/lib/website-estimator": estimatorMod,
    },
    {
      fetch: mockFetch,
      process: {
        env: { N8N_LEAD_WEBHOOK: "https://mock-webhook.local/lead-test" },
      },
    },
  );
}

let reqCounter = 0;
function makeLeadRequest(body) {
  return new Request("https://yoursitesolution.com/api/lead", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      referer: "https://yoursitesolution.com/contact",
      "user-agent": "YSS-Test-Runner/1.0",
      "x-forwarded-for": `198.51.100.${++reqCounter}`,
    },
    body: JSON.stringify(body),
  });
}

(async () => {
  // Test A: Standard contact form without website_estimate remains untouched
  await checkAsync("webhook: contact submission without estimate preserves existing payload", async () => {
    let captured = null;
    const api = createLeadRoute(async (url, opts) => {
      assert.equal(url, "https://mock-webhook.local/lead-test");
      captured = JSON.parse(opts.body);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    const res = await api.POST(
      makeLeadRequest({
        form_type: "contact",
        source: "yoursitesolution.com",
        name: "Jane Builder",
        business_name: "Coastal Plumbing",
        email: "jane@example.com",
        phone: "252-555-0101",
        preferred_contact: "text",
        budget: "750-1499",
        details: "Need a clean 4-page plumbing site.",
      }),
    );

    assert.equal(res.status, 200);
    assert.ok(captured);
    assert.equal(captured.form_type, "contact");
    assert.equal(captured.name, "Jane Builder");
    assert.equal(captured.business_name, "Coastal Plumbing");
    assert.equal(captured.details, "Need a clean 4-page plumbing site.");
    assert.equal("website_estimate" in captured, false);
  });

  // Test B: Contact form WITH tampered client prices is authoritatively recalculated server-side
  await checkAsync("webhook: server recalculates tampered client prices authoritatively", async () => {
    let captured = null;
    const api = createLeadRoute(async (_url, opts) => {
      captured = JSON.parse(opts.body);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    const res = await api.POST(
      makeLeadRequest({
        form_type: "contact",
        source: "yoursitesolution.com",
        name: "Alex Owner",
        business_name: "Soundside Club",
        email: "alex@example.com",
        details: "Attached my estimate from the pricing configurator.",
        website_estimate: {
          estimate_reference: "YSS-ABC123-9Z8Y",
          originating_page: "/contact",
          category_id: "membership",
          website_size: "business",
          additional_pages: 0,
          contact_form: true,
          selected_feature_ids: ["gallery", "members"],
          optional_care_plan: false,
          payment_schedule: "full",
          additional_requirements: "Member portal for club videos",
          // Tampered fields the server MUST ignore:
          build_estimate: 1,
          ongoing_monthly: 0,
          ongoing_quarterly: 0,
          dashboard_level: null,
          dashboard_monthly: 0,
          first_year_estimate: 1,
        },
      }),
    );

    assert.equal(res.status, 200);
    assert.ok(captured?.website_estimate);
    const est = captured.website_estimate;
    assert.equal(est.estimate_reference, "YSS-ABC123-9Z8Y");
    assert.equal(est.estimate_version, "2.0");
    assert.equal(est.originating_page, "/contact");
    assert.equal(est.source, "contact");
    assert.equal(est.category, "Membership & content");
    assert.equal(est.website_size, "business");
    assert.equal(est.build_estimate, 1100);
    assert.equal(est.dashboard_level, "advanced");
    assert.equal(est.dashboard_monthly, 35);
    assert.equal(est.ongoing_monthly, 35);
    assert.equal(est.ongoing_quarterly, 105);
    assert.equal(est.first_year_estimate, 1520);
    assert.deepEqual([...est.auto_added_prerequisite_ids], ["admin"]);
    assert.equal(est.estimate_only, true);
    assert.equal(est.standard_hosting_included, true);
  });

  // Test C: Free-demo submission with full membership + analytics + custom quote + monthly schedule
  await checkAsync("webhook: free-demo submission includes full verified website_estimate object", async () => {
    let captured = null;
    const api = createLeadRoute(async (_url, opts) => {
      captured = JSON.parse(opts.body);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    const res = await api.POST(
      makeLeadRequest({
        form_type: "demo",
        source: "yoursitesolution.com",
        name: "Sam Renter",
        business_name: "Crystal Coast Rentals",
        email: "sam@example.com",
        business_summary: "Equipment and boat rentals along the coast.",
        target_customer: "Vacationers and contractors",
        website_estimate: {
          estimate_reference: "YSS-DEMO99-ABCD",
          originating_page: "/free-demo",
          category_id: "membership",
          website_size: "business",
          additional_pages: 0,
          contact_form: true,
          selected_feature_ids: [
            "gallery",
            "members",
            "privateVideo",
            "marketing",
            "paidMembers",
            "tiers",
            "subscriptionReporting",
            "analytics",
            "reservation",
          ],
          optional_care_plan: false,
          payment_schedule: "monthly",
          additional_requirements: "Custom booking window rules",
        },
      }),
    );

    assert.equal(res.status, 200);
    assert.ok(captured?.website_estimate);
    const est = captured.website_estimate;
    assert.equal(captured.form_type, "demo");
    assert.equal(captured.business_summary, "Equipment and boat rentals along the coast.");
    assert.equal(est.source, "free_demo");
    assert.equal(est.originating_page, "/free-demo");
    assert.equal(est.build_estimate, 2500);
    assert.equal(est.dashboard_level, "advanced");
    assert.equal(est.analytics_tracking, true);
    assert.equal(est.analytics_monthly, 10);
    assert.equal(est.ongoing_monthly, 45);
    assert.equal(est.ongoing_quarterly, 135);
    assert.equal(est.monthly_build_payment, 250);
    assert.equal(est.monthly_combined_payment, 295);
    assert.equal(est.scheduled_build_total, 3000);
    assert.equal(est.first_year_estimate, 3000 + 12 * 45);
    assert.equal(est.custom_quote_needed, true);
    assert.deepEqual([...est.unpriced_items], ["Custom reservation system"]);
    assert.equal(est.additional_requirements, "Custom booking window rules");
  });

  // Test D: Reject unknown feature ID and do not call webhook
  await checkAsync("webhook: rejects unrecognized feature ID with HTTP 400", async () => {
    let called = false;
    const api = createLeadRoute(async () => {
      called = true;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    const res = await api.POST(
      makeLeadRequest({
        form_type: "contact",
        name: "Test",
        business_name: "Biz",
        email: "test@example.com",
        details: "Testing bad feature ID",
        website_estimate: {
          website_size: "business",
          additional_pages: 0,
          contact_form: true,
          selected_feature_ids: ["notARealFeature"],
          optional_care_plan: false,
          payment_schedule: "full",
        },
      }),
    );

    assert.equal(res.status, 400);
    assert.equal(called, false);
  });

  // Test E: Direct validator rejects out-of-range additional_pages
  check("validator: rejects out-of-range additional_pages", () => {
    const res = validateAndRecomputeWebsiteEstimate(
      {
        website_size: "single",
        additional_pages: 99,
        contact_form: true,
        selected_feature_ids: [],
        optional_care_plan: false,
        payment_schedule: "full",
      },
      { formType: "contact" },
    );
    assert.equal(res.ok, false);
  });

  console.log(
    `Passed all ${passed} website configurator, pricing, dependency, and safe mock-webhook checks.`,
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
