// Authoritative v2.2 pricing, dependency, category, and /api/lead webhook contract tests.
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

// Authoritative v2.2 test cases (for automated tests only — never public presets)
const V2_2_TEST_CASES = [
  { name: "Single page, no extras", size: "single", selected: [], build: 300, monthly: 0 },
  { name: "Business website, no extras", size: "business", selected: [], build: 750, monthly: 0 },
  { name: "Gallery and free-to-join membership", size: "business", selected: ["gallery", "members"], build: 1100, monthly: 35 },
  { name: "Gallery, member accounts, protected video, email marketing", size: "business", selected: ["gallery", "members", "privateVideo", "marketing"], build: 1500, monthly: 35 },
  { name: "Gallery, member accounts, protected video, email marketing, paid membership, tiers, billing reporting", size: "business", selected: ["gallery", "members", "privateVideo", "marketing", "paidMembers", "tiers", "subscriptionReporting"], build: 2500, monthly: 35 },
  { name: "Advanced dashboard and analytics", size: "business", selected: ["members", "analytics"], build: 1050, monthly: 45 },
  { name: "Contact form photo attachment", size: "business", selected: ["photoUpload"], build: 800, monthly: 0 },
  { name: "Google reviews", size: "business", selected: ["googleReviews"], build: 850, monthly: 0 },
  { name: "Independent reviews with dashboard", size: "business", selected: ["independentReviews"], build: 1050, monthly: 25 },
  { name: "Analytics only", size: "business", selected: ["analytics"], build: 750, monthly: 10 },
  { name: "Custom integration excluded from total", size: "business", selected: ["existingIntegration"], build: 750, monthly: 0, pending: 1 },
];

// 1. Version, hosting wording, and v2.2 catalog rules
check("version is 2.2 and hosting notice matches prompt verbatim", () => {
  assert.equal(WEBSITE_CONFIGURATOR_CONFIG.version, "2.2");
  assert.equal(
    EXACT_HOSTING_NOTICE,
    "Standard website hosting is included. Websites requiring unusually high traffic, storage, bandwidth or additional paid services may incur additional hosting costs, which will be discussed beforehand.",
  );
  assert.equal(WEBSITE_CONFIGURATOR_CONFIG.hostingNotice, EXACT_HOSTING_NOTICE);
});

check("v2.2 catalog has exact 44 features and excludes superseded older-version features", () => {
  assert.equal(VISIBLE_FEATURES.length, 44);
  for (const removedId of [
    "serviceRequest",
    "estimates",
    "reviews",
    "subscribers",
    "emailMarketing",
    "emailReplies",
    "contactPhotoUploads",
  ]) {
    assert.equal(FEATURE_MAP[removedId], undefined, `Superseded feature ${removedId} must not exist`);
  }
  assert.equal(FEATURE_MAP.photoUpload?.price, 50);
  assert.equal(FEATURE_MAP.photoUpload?.requiresContactForm, true);
  assert.equal(FEATURE_MAP.googleReviews?.price, 100);
  assert.equal(FEATURE_MAP.independentReviews?.price, 150);
  assert.deepEqual([...(FEATURE_MAP.independentReviews?.deps ?? [])], ["admin"]);
  assert.equal(FEATURE_MAP.independentReviews?.dashboard, "basic");
  assert.equal(FEATURE_MAP.analytics?.price, 0);
  assert.equal(FEATURE_MAP.analytics?.monthlyPrice, 10);
  assert.deepEqual([...(FEATURE_MAP.marketing?.deps ?? [])], ["admin"]);
});

check("all 8 categories have essential [admin, analytics] and zero duplicate features", () => {
  assert.equal(VISIBLE_CATEGORIES.length, 8);
  assert.deepEqual([...WEBSITE_CONFIGURATOR_CONFIG.essentialRecommendedFeatureIds], [
    "admin",
    "analytics",
  ]);
  const allVisibleIds = new Set(VISIBLE_FEATURES.map((f) => f.id));

  for (const cat of VISIBLE_CATEGORIES) {
    const partition = getCategoryFeaturePartition(cat.id);
    const recIds = partition.recommended.map((f) => f.id);
    const extraIds = partition.additionalByGroup.flatMap((g) =>
      g.features.map((f) => f.id),
    );
    const combined = [...recIds, ...extraIds];
    assert.ok(recIds.includes("admin"), `${cat.id} missing admin`);
    assert.ok(recIds.includes("analytics"), `${cat.id} missing analytics`);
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

check("every feature has a real-world scenario", () => {
  for (const feature of VISIBLE_FEATURES) {
    assert.ok(
      typeof feature.scenario === "string" && feature.scenario.trim().length > 20,
      `Feature ${feature.id} missing meaningful scenario`,
    );
  }
});

// 2. All 11 authoritative v2.2 test cases
for (const tc of V2_2_TEST_CASES) {
  check(`v2.2 testCase: ${tc.name}`, () => {
    const e = calculateWebsiteEstimate({
      category: "service",
      size: tc.size,
      extraPages: 0,
      contactForm: true,
      selectedFeatureIds: tc.selected,
      carePlan: false,
      paymentSchedule: "full",
      notes: "",
    });
    assert.equal(e.buildTotal, tc.build);
    assert.equal(e.monthlyRecurringTotal, tc.monthly);
    assert.equal(e.quarterlyRecurringTotal, tc.monthly * 3);
    if (tc.pending !== undefined) {
      assert.equal(e.customQuoteFeatures.length, tc.pending);
    }
  });
}

// 3. Payment schedules, contact-form coupling, care plan, and transitive dependencies
check("payment schedules match exact formulas (monthly = build/10, quarterly = build*0.30)", () => {
  const single = calculateWebsiteEstimate({
    category: "information",
    size: "single",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: [],
    carePlan: false,
    paymentSchedule: "monthly",
    notes: "",
  });
  assert.equal(single.monthlyBuildPayment, 30);
  assert.equal(single.quarterlyBuildPayment, 90);
  assert.equal(single.scheduledBuildTotal, 360);
  assert.equal(single.dueUpfront, 30);
  assert.equal(single.dueUpfrontBuild, 30);
  assert.equal(single.dueUpfrontOngoing, 0);
  assert.equal(single.dueUpfrontOngoingPeriod, "month");
  assert.equal(single.selectedFirstYearTotal, 360);

  const bizFull = calculateWebsiteEstimate({
    category: "service",
    size: "business",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: ["gallery", "googleReviews", "photoUpload"],
    carePlan: false,
    paymentSchedule: "full",
    notes: "",
  });
  // build: 750 + 150 admin + 50 gallery + 100 googleReviews + 50 photoUpload = 1100; basic dashboard = 25/mo
  // due upfront (full): 1100 build + 25 1st month = 1125 (NOT 1400!)
  assert.equal(bizFull.buildTotal, 1100);
  assert.equal(bizFull.monthlyRecurringTotal, 25);
  assert.equal(bizFull.dueUpfrontBuild, 1100);
  assert.equal(bizFull.dueUpfrontOngoing, 25);
  assert.equal(bizFull.dueUpfrontOngoingPeriod, "month");
  assert.equal(bizFull.dueUpfront, 1125);
  assert.equal(bizFull.selectedFirstYearTotal, 1400);

  const bizMonthly = calculateWebsiteEstimate({
    category: "service",
    size: "business",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: ["gallery", "googleReviews", "photoUpload"],
    carePlan: false,
    paymentSchedule: "monthly",
    notes: "",
  });
  // due upfront (monthly): 110 1st build + 25 1st month = 135
  assert.equal(bizMonthly.dueUpfrontBuild, 110);
  assert.equal(bizMonthly.dueUpfrontOngoing, 25);
  assert.equal(bizMonthly.dueUpfrontOngoingPeriod, "month");
  assert.equal(bizMonthly.dueUpfront, 135);

  const biz = calculateWebsiteEstimate({
    category: "membership",
    size: "business",
    extraPages: 0,
    contactForm: true,
    selectedFeatureIds: ["members", "analytics"],
    carePlan: true,
    paymentSchedule: "quarterly",
    notes: "",
  });
  // build: 750 + 150 (admin) + 150 (members) = 1050; recurring: 35 (adv) + 10 (analytics) + 25 (care) = 70/mo (210/qtr)
  // due upfront (quarterly): 315 1st quarterly build + 210 1st quarter ongoing = 525
  assert.equal(biz.buildTotal, 1050);
  assert.equal(biz.monthlyRecurringTotal, 70);
  assert.equal(biz.quarterlyRecurringTotal, 210);
  assert.equal(biz.monthlyBuildPayment, 105);
  assert.equal(biz.monthlyCombinedPayment, 175);
  assert.equal(biz.quarterlyBuildPayment, 315);
  assert.equal(biz.quarterlyCombinedPayment, 525);
  assert.equal(biz.dueUpfrontBuild, 315);
  assert.equal(biz.dueUpfrontOngoing, 210);
  assert.equal(biz.dueUpfrontOngoingPeriod, "quarter");
  assert.equal(biz.dueUpfront, 525);
  assert.equal(biz.scheduledBuildTotal, 1260);
  assert.equal(biz.selectedFirstYearTotal, 1260 + 12 * 70);
});

check("photoUpload forces contactForm true when selected", () => {
  const e = calculateWebsiteEstimate({
    category: "service",
    size: "business",
    extraPages: 0,
    contactForm: false,
    selectedFeatureIds: ["photoUpload"],
    carePlan: false,
    paymentSchedule: "full",
    notes: "",
  });
  assert.equal(e.contactForm, true);
  assert.equal(e.buildTotal, 800);
});

check("transitive custom-quote dependencies exclude unpriced items while pricing prerequisites once", () => {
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
  assert.ok(
    getRequiringFeatureNames("admin", ["pickupShipping"]).includes(
      "Pickup or shipping options",
    ),
  );
});

check("plain-text copy output reflects v2.2 labels, exact hosting wording, and non-binding notice", () => {
  const text = formatEstimatePlainText(
    {
      category: "service",
      size: "single",
      extraPages: 0,
      contactForm: true,
      selectedFeatureIds: ["photoUpload", "articles", "analytics"],
      carePlan: false,
      paymentSchedule: "monthly",
      notes: "Need a simple plumber site",
    },
    "YSS-TEST-2200",
  );
  assert.ok(text.includes("YSS-TEST-2200"));
  assert.ok(text.includes("Included with dashboard"));
  assert.ok(text.includes("$10/month"));
  assert.ok(text.includes(EXACT_HOSTING_NOTICE));
  assert.ok(text.includes("not a binding quote"));
});

// 4. Server-side /api/lead webhook integration tests (mocked fetch, zero live calls)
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
      "user-agent": "YSS-Test-Runner/2.2",
      "x-forwarded-for": `198.51.100.${++reqCounter}`,
    },
    body: JSON.stringify(body),
  });
}

(async () => {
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
    assert.equal("website_estimate" in captured, false);
  });

  await checkAsync("webhook: server recalculates tampered client prices authoritatively (v2.2)", async () => {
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
          selected_feature_ids: ["gallery", "members", "analytics"],
          optional_care_plan: false,
          payment_schedule: "full",
          additional_requirements: "Member portal for club videos",
          build_estimate: 1,
          ongoing_monthly: 0,
          feature_monthly: 0,
          dashboard_monthly: 0,
          first_year_estimate: 1,
        },
      }),
    );

    assert.equal(res.status, 200);
    assert.ok(captured?.website_estimate);
    const est = captured.website_estimate;
    assert.equal(est.estimate_reference, "YSS-ABC123-9Z8Y");
    assert.equal(est.estimate_version, "2.2");
    assert.equal(est.originating_page, "/contact");
    assert.equal(est.build_estimate, 1100);
    assert.equal(est.dashboard_level, "advanced");
    assert.equal(est.dashboard_monthly, 35);
    assert.equal(est.feature_monthly, 10);
    assert.equal(est.ongoing_monthly, 45);
    assert.equal(est.ongoing_quarterly, 135);
    assert.equal(est.due_upfront_build, 1100);
    assert.equal(est.due_upfront_ongoing, 45);
    assert.equal(est.due_upfront_ongoing_period, "month");
    assert.equal(est.due_upfront, 1145);
    assert.equal(est.first_year_estimate, 1100 + 12 * 45);
    assert.deepEqual([...est.auto_added_prerequisite_ids], ["admin"]);
    const analyticsRow = est.selected_features.find((f) => f.id === "analytics");
    assert.equal(analyticsRow.ongoing_monthly, 10);
  });

  await checkAsync("webhook: free-demo submission with reviews, photoUpload, and custom integration", async () => {
    let captured = null;
    const api = createLeadRoute(async (_url, opts) => {
      captured = JSON.parse(opts.body);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    const res = await api.POST(
      makeLeadRequest({
        form_type: "demo",
        source: "yoursitesolution.com",
        name: "Sam Service",
        business_name: "Crystal Coast Plumbing",
        email: "sam@example.com",
        business_summary: "Residential plumbing in Carteret County.",
        website_estimate: {
          estimate_reference: "YSS-DEMO22-ABCD",
          originating_page: "/free-demo",
          category_id: "service",
          website_size: "business",
          additional_pages: 0,
          contact_form: false, // server must enforce true because photoUpload is selected
          selected_feature_ids: [
            "photoUpload",
            "googleReviews",
            "independentReviews",
            "existingIntegration",
          ],
          optional_care_plan: false,
          payment_schedule: "monthly",
          additional_requirements: "Connect to ServiceTitan if possible",
        },
      }),
    );

    assert.equal(res.status, 200);
    const est = captured.website_estimate;
    // 750 base + 150 admin (auto) + 50 photoUpload + 100 googleReviews + 150 independentReviews = 1200; existingIntegration excluded
    assert.equal(est.estimate_version, "2.2");
    assert.equal(est.contact_form, true);
    assert.equal(est.build_estimate, 1200);
    assert.equal(est.dashboard_level, "basic");
    assert.equal(est.dashboard_monthly, 25);
    assert.equal(est.ongoing_monthly, 25);
    assert.equal(est.monthly_build_payment, 120);
    assert.equal(est.monthly_combined_payment, 145);
    assert.equal(est.due_upfront_build, 120);
    assert.equal(est.due_upfront_ongoing, 25);
    assert.equal(est.due_upfront_ongoing_period, "month");
    assert.equal(est.due_upfront, 145);
    assert.equal(est.custom_quote_needed, true);
    assert.deepEqual([...est.unpriced_items], ["Custom existing-software integration"]);
  });

  await checkAsync("webhook: rejects superseded or unknown feature IDs with HTTP 400", async () => {
    let called = false;
    const api = createLeadRoute(async () => {
      called = true;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    for (const badId of ["reviews", "subscribers", "emailReplies", "serviceRequest", "notReal"]) {
      const res = await api.POST(
        makeLeadRequest({
          form_type: "contact",
          name: "Test",
          business_name: "Biz",
          email: "test@example.com",
          details: "Testing rejected feature ID",
          website_estimate: {
            website_size: "business",
            additional_pages: 0,
            contact_form: true,
            selected_feature_ids: [badId],
            optional_care_plan: false,
            payment_schedule: "full",
          },
        }),
      );
      assert.equal(res.status, 400, `Expected 400 for feature ID ${badId}`);
    }
    assert.equal(called, false);
  });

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
    `Passed all ${passed} v2.2 website configurator, pricing, dependency, and safe mock-webhook checks.`,
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
