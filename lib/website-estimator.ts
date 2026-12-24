import {
  BASE_SIZE_MAP,
  CATEGORY_MAP,
  FEATURE_MAP,
  VISIBLE_FEATURES,
  WEBSITE_CONFIGURATOR_CONFIG,
  type CalculatorFeature,
  type DashboardTier,
  type FeatureGroupId,
  type PaymentScheduleId,
  type WebsiteCategoryId,
  type WebsiteSizeId,
} from "@/config/website-configurator";

export type EstimateSource = "free_demo" | "contact" | "configurator";
export type OriginatingPage = "/free-demo" | "/contact" | "/pricing";

export interface WebsiteEstimateSelectionInput {
  category: WebsiteCategoryId | null;
  size: WebsiteSizeId;
  extraPages: number;
  contactForm: boolean;
  selectedFeatureIds: readonly string[];
  carePlan: boolean;
  paymentSchedule: PaymentScheduleId;
  notes: string;
}

export interface ResolvedFeaturesResult {
  explicitIds: string[];
  resolvedIds: Set<string>;
  autoAddedIds: string[];
  features: CalculatorFeature[];
}

export interface WebsiteEstimateCalculation {
  category: { id: WebsiteCategoryId; name: string } | null;
  size: WebsiteSizeId;
  sizeLabel: string;
  basePrice: number;
  extraPages: number;
  additionalPagesPrice: number;
  contactForm: boolean;
  explicitFeatureIds: string[];
  resolvedFeatureIds: string[];
  autoAddedFeatureIds: string[];
  features: CalculatorFeature[];
  pricedFeatures: CalculatorFeature[];
  customQuoteFeatures: CalculatorFeature[];
  recurringFeatures: CalculatorFeature[];
  featuresBuildTotal: number;
  buildTotal: number;
  dashboardLevel: DashboardTier | null;
  dashboardMonthly: number;
  carePlan: boolean;
  carePlanMonthly: number;
  analyticsTracking: boolean;
  analyticsMonthly: number;
  featureRecurringMonthly: number;
  monthlyRecurringTotal: number;
  quarterlyRecurringTotal: number;
  paymentSchedule: PaymentScheduleId;
  scheduledBuildTotal: number;
  monthlyBuildPayment: number;
  monthlyCombinedPayment: number;
  quarterlyBuildPayment: number;
  quarterlyCombinedPayment: number;
  firstYearPayInFull: number;
  firstYearScheduled: number;
  selectedBuildTotal: number;
  dueUpfrontBuild: number;
  dueUpfrontOngoing: number;
  dueUpfrontOngoingPeriod: "month" | "quarter";
  dueUpfront: number;
  selectedFirstYearTotal: number;
}

export interface WebsiteEstimateFeatureItem {
  id: string;
  name: string;
  build_price: number | null;
  ongoing_monthly: number;
  requires_quote: boolean;
  price_range: readonly [number, number] | null;
  auto_added: boolean;
}

export interface WebsiteEstimatePrerequisiteItem {
  id: string;
  name: string;
  build_price: number | null;
  ongoing_monthly: number;
}

export interface WebsiteEstimatePayload {
  estimate_reference: string;
  estimate_version: string;
  source: EstimateSource;
  originating_page: OriginatingPage;
  category_id: WebsiteCategoryId | null;
  category: string | null;
  website_size: WebsiteSizeId;
  website_size_label: string;
  additional_pages: number;
  contact_form: boolean;
  selected_feature_ids: string[];
  resolved_feature_ids: string[];
  auto_added_prerequisite_ids: string[];
  auto_added_prerequisites: WebsiteEstimatePrerequisiteItem[];
  selected_features: WebsiteEstimateFeatureItem[];
  dashboard_level: DashboardTier | null;
  dashboard_monthly: number;
  feature_monthly: number;
  optional_care_plan: boolean;
  care_plan_monthly: number;
  analytics_tracking: boolean;
  analytics_monthly: number;
  build_estimate: number;
  ongoing_monthly: number;
  ongoing_quarterly: number;
  payment_schedule: PaymentScheduleId;
  monthly_build_payment: number;
  monthly_combined_payment: number;
  quarterly_build_payment: number;
  quarterly_combined_payment: number;
  scheduled_build_total: number;
  due_upfront_build: number;
  due_upfront_ongoing: number;
  due_upfront_ongoing_period: "month" | "quarter";
  due_upfront: number;
  first_year_estimate: number;
  custom_quote_needed: boolean;
  unpriced_items: string[];
  unpriced_feature_ids: string[];
  additional_requirements: string;
  estimate_only: true;
  standard_hosting_included: true;
  hosting_notice: string;
  created_at: string;
}

/**
 * Raw selection payload submitted from the browser to `/api/lead`.
 * The server ignores any client-computed dollar amounts and recomputes all
 * pricing from `WEBSITE_CONFIGURATOR_CONFIG`.
 */
export interface WebsiteEstimateSubmissionInput {
  estimate_reference?: string;
  estimate_version?: string;
  source?: EstimateSource;
  originating_page?: OriginatingPage;
  category_id?: WebsiteCategoryId | null;
  website_size: WebsiteSizeId;
  additional_pages: number;
  contact_form: boolean;
  selected_feature_ids: string[];
  optional_care_plan: boolean;
  payment_schedule: PaymentScheduleId;
  additional_requirements?: string;
}

const VALID_SIZES = new Set<WebsiteSizeId>(["single", "business"]);
const VALID_SCHEDULES = new Set<PaymentScheduleId>(["full", "monthly", "quarterly"]);
const VALID_ORIGINATING_PAGES = new Set<OriginatingPage>([
  "/free-demo",
  "/contact",
  "/pricing",
]);
const REFERENCE_PATTERN = /^YSS-[A-Z0-9]{4,16}-[A-Z0-9]{3,10}$/;

export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

export function isCustomQuoteFeature(feature: CalculatorFeature): boolean {
  return feature.price === null || feature.customQuote === true;
}

export function generateEstimateReference(): string {
  const timestampPart = Date.now().toString(36).toUpperCase();
  const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "X");
  return `YSS-${timestampPart}-${randomPart}`;
}

export function clampExtraPages(value: unknown): number {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(
    WEBSITE_CONFIGURATOR_CONFIG.additionalPage.min,
    Math.min(WEBSITE_CONFIGURATOR_CONFIG.additionalPage.max, Math.floor(numeric)),
  );
}

export function isValidCategoryId(value: unknown): value is WebsiteCategoryId {
  return typeof value === "string" && value in CATEGORY_MAP && CATEGORY_MAP[value as WebsiteCategoryId].visible;
}

export function isValidFeatureId(value: unknown): value is string {
  return typeof value === "string" && value in FEATURE_MAP && FEATURE_MAP[value].visible;
}

export function resolveSelectedFeatures(
  selectedIds: readonly string[],
): ResolvedFeaturesResult {
  const explicitSet = new Set<string>();
  for (const id of selectedIds) {
    if (isValidFeatureId(id)) {
      explicitSet.add(id);
    }
  }
  const explicitIds = [...explicitSet];
  const resolvedIds = new Set<string>();

  const visit = (id: string) => {
    if (resolvedIds.has(id)) return;
    const feature = FEATURE_MAP[id];
    if (!feature || !feature.visible) return;
    resolvedIds.add(id);
    for (const depId of feature.deps ?? []) {
      visit(depId);
    }
  };

  for (const id of explicitIds) {
    visit(id);
  }

  const features = VISIBLE_FEATURES.filter((feature) => resolvedIds.has(feature.id));
  const autoAddedIds = features
    .map((feature) => feature.id)
    .filter((id) => !explicitSet.has(id));

  return {
    explicitIds,
    resolvedIds,
    autoAddedIds,
    features,
  };
}

/**
 * Returns the names of other explicitly selected features that require `featureId`.
 */
export function getRequiringFeatureNames(
  featureId: string,
  selectedIds: readonly string[],
): string[] {
  const requiringNames: string[] = [];
  for (const otherId of selectedIds) {
    if (otherId === featureId || !isValidFeatureId(otherId)) continue;
    const { resolvedIds } = resolveSelectedFeatures([otherId]);
    if (resolvedIds.has(featureId)) {
      requiringNames.push(FEATURE_MAP[otherId].name);
    }
  }
  return requiringNames;
}

export function isFeatureRequiredByOthers(
  featureId: string,
  selectedIds: readonly string[],
): boolean {
  return getRequiringFeatureNames(featureId, selectedIds).length > 0;
}

export interface CategoryFeaturePartition {
  recommended: CalculatorFeature[];
  additionalByGroup: { group: FeatureGroupId; features: CalculatorFeature[] }[];
}

export function getCategoryFeaturePartition(
  categoryId: WebsiteCategoryId | null,
): CategoryFeaturePartition {
  const category =
    (categoryId && CATEGORY_MAP[categoryId]) ||
    WEBSITE_CONFIGURATOR_CONFIG.categories[0];

  const recommendedIdOrder = [
    ...new Set([
      ...category.recommendedFeatureIds,
      ...WEBSITE_CONFIGURATOR_CONFIG.essentialRecommendedFeatureIds,
    ]),
  ].filter((id) => isValidFeatureId(id));

  const recommendedSet = new Set(recommendedIdOrder);
  const recommended = recommendedIdOrder.map((id) => FEATURE_MAP[id]);

  const remaining = VISIBLE_FEATURES.filter(
    (feature) => !recommendedSet.has(feature.id),
  );

  const additionalByGroup: {
    group: FeatureGroupId;
    features: CalculatorFeature[];
  }[] = [];

  for (const group of WEBSITE_CONFIGURATOR_CONFIG.featureGroupOrder) {
    const groupFeatures = remaining.filter((feature) => feature.group === group);
    if (groupFeatures.length > 0) {
      additionalByGroup.push({ group, features: groupFeatures });
    }
  }

  return { recommended, additionalByGroup };
}

export function calculateWebsiteEstimate(
  input: WebsiteEstimateSelectionInput,
): WebsiteEstimateCalculation {
  const size: WebsiteSizeId = VALID_SIZES.has(input.size) ? input.size : "business";
  const sizeConfig = BASE_SIZE_MAP[size];
  const extraPages = clampExtraPages(input.extraPages);
  const paymentSchedule: PaymentScheduleId = VALID_SCHEDULES.has(input.paymentSchedule)
    ? input.paymentSchedule
    : "full";

  const { explicitIds, resolvedIds, autoAddedIds, features } =
    resolveSelectedFeatures(input.selectedFeatureIds);
  const requiresContactForm = features.some((feature) => feature.requiresContactForm);
  const contactForm = requiresContactForm ? true : input.contactForm !== false;

  const basePrice = sizeConfig.price;
  const additionalPagesPrice =
    extraPages * WEBSITE_CONFIGURATOR_CONFIG.additionalPage.price;

  const pricedFeatures = features.filter((feature) => !isCustomQuoteFeature(feature));
  const customQuoteFeatures = features.filter((feature) => isCustomQuoteFeature(feature));
  const recurringFeatures = features.filter(
    (feature) => (feature.monthlyPrice ?? 0) > 0,
  );

  const featuresBuildTotal = pricedFeatures.reduce(
    (sum, feature) => sum + (feature.price ?? 0),
    0,
  );
  const buildTotal = roundCurrency(basePrice + additionalPagesPrice + featuresBuildTotal);

  let dashboardLevel: DashboardTier | null = null;
  for (const feature of features) {
    if (feature.dashboard === "advanced") {
      dashboardLevel = "advanced";
    } else if (feature.dashboard === "basic" && dashboardLevel === null) {
      dashboardLevel = "basic";
    }
  }

  const dashboardMonthly = dashboardLevel
    ? WEBSITE_CONFIGURATOR_CONFIG.dashboardTiers[dashboardLevel].monthlyPrice
    : 0;

  const carePlan = Boolean(input.carePlan);
  const carePlanMonthly = carePlan
    ? WEBSITE_CONFIGURATOR_CONFIG.carePlan.monthlyPrice
    : 0;

  const analyticsId = WEBSITE_CONFIGURATOR_CONFIG.analyticsFeatureId;
  const analyticsTracking = resolvedIds.has(analyticsId);
  const analyticsMonthly = analyticsTracking
    ? (FEATURE_MAP[analyticsId]?.monthlyPrice ?? 0)
    : 0;

  const featureRecurringMonthly = recurringFeatures.reduce(
    (sum, feature) => sum + (feature.monthlyPrice ?? 0),
    0,
  );

  const monthlyRecurringTotal = roundCurrency(
    dashboardMonthly + carePlanMonthly + featureRecurringMonthly,
  );
  const quarterlyRecurringTotal = roundCurrency(monthlyRecurringTotal * 3);

  const { markupMultiplier, monthlyInstallments, quarterlyInstallments } =
    WEBSITE_CONFIGURATOR_CONFIG.paymentPlan;

  const scheduledBuildTotal = roundCurrency(buildTotal * markupMultiplier);
  const monthlyBuildPayment = roundCurrency(scheduledBuildTotal / monthlyInstallments);
  const monthlyCombinedPayment = roundCurrency(
    monthlyBuildPayment + monthlyRecurringTotal,
  );
  const quarterlyBuildPayment = roundCurrency(
    scheduledBuildTotal / quarterlyInstallments,
  );
  const quarterlyCombinedPayment = roundCurrency(
    quarterlyBuildPayment + quarterlyRecurringTotal,
  );

  const firstYearPayInFull = roundCurrency(buildTotal + 12 * monthlyRecurringTotal);
  const firstYearScheduled = roundCurrency(
    scheduledBuildTotal + 12 * monthlyRecurringTotal,
  );

  const selectedBuildTotal =
    paymentSchedule === "full" ? buildTotal : scheduledBuildTotal;
  const dueUpfrontBuild =
    paymentSchedule === "monthly"
      ? monthlyBuildPayment
      : paymentSchedule === "quarterly"
        ? quarterlyBuildPayment
        : buildTotal;
  const dueUpfrontOngoingPeriod: "month" | "quarter" =
    paymentSchedule === "quarterly" ? "quarter" : "month";
  const dueUpfrontOngoing =
    paymentSchedule === "quarterly"
      ? quarterlyRecurringTotal
      : monthlyRecurringTotal;
  const dueUpfront = roundCurrency(dueUpfrontBuild + dueUpfrontOngoing);
  const selectedFirstYearTotal =
    paymentSchedule === "full" ? firstYearPayInFull : firstYearScheduled;

  const categoryOption = input.category && isValidCategoryId(input.category)
    ? CATEGORY_MAP[input.category]
    : null;

  return {
    category: categoryOption
      ? { id: categoryOption.id, name: categoryOption.name }
      : null,
    size,
    sizeLabel: sizeConfig.shortLabel,
    basePrice,
    extraPages,
    additionalPagesPrice,
    contactForm,
    explicitFeatureIds: explicitIds,
    resolvedFeatureIds: features.map((feature) => feature.id),
    autoAddedFeatureIds: autoAddedIds,
    features,
    pricedFeatures,
    customQuoteFeatures,
    recurringFeatures,
    featuresBuildTotal,
    buildTotal,
    dashboardLevel,
    dashboardMonthly,
    carePlan,
    carePlanMonthly,
    analyticsTracking,
    analyticsMonthly,
    featureRecurringMonthly,
    monthlyRecurringTotal,
    quarterlyRecurringTotal,
    paymentSchedule,
    scheduledBuildTotal,
    monthlyBuildPayment,
    monthlyCombinedPayment,
    quarterlyBuildPayment,
    quarterlyCombinedPayment,
    firstYearPayInFull,
    firstYearScheduled,
    selectedBuildTotal,
    dueUpfrontBuild,
    dueUpfrontOngoing,
    dueUpfrontOngoingPeriod,
    dueUpfront,
    selectedFirstYearTotal,
  };
}

export function buildWebsiteEstimatePayload(
  input: WebsiteEstimateSelectionInput,
  options: {
    reference: string;
    source: EstimateSource;
    originatingPage: OriginatingPage;
    createdAt?: string;
  },
): WebsiteEstimatePayload {
  const calc = calculateWebsiteEstimate(input);
  const explicitSet = new Set(calc.explicitFeatureIds);

  return {
    estimate_reference: options.reference,
    estimate_version: WEBSITE_CONFIGURATOR_CONFIG.version,
    source: options.source,
    originating_page: options.originatingPage,
    category_id: calc.category?.id ?? null,
    category: calc.category?.name ?? null,
    website_size: calc.size,
    website_size_label: calc.sizeLabel,
    additional_pages: calc.extraPages,
    contact_form: calc.contactForm,
    selected_feature_ids: calc.explicitFeatureIds,
    resolved_feature_ids: calc.resolvedFeatureIds,
    auto_added_prerequisite_ids: calc.autoAddedFeatureIds,
    auto_added_prerequisites: calc.features
      .filter((feature) => !explicitSet.has(feature.id))
      .map((feature) => ({
        id: feature.id,
        name: feature.name,
        build_price: isCustomQuoteFeature(feature) ? null : feature.price,
        ongoing_monthly: feature.monthlyPrice ?? 0,
      })),
    selected_features: calc.features.map((feature) => ({
      id: feature.id,
      name: feature.name,
      build_price: isCustomQuoteFeature(feature) ? null : feature.price,
      ongoing_monthly: feature.monthlyPrice ?? 0,
      requires_quote: isCustomQuoteFeature(feature),
      price_range: feature.priceRange ?? null,
      auto_added: !explicitSet.has(feature.id),
    })),
    dashboard_level: calc.dashboardLevel,
    dashboard_monthly: calc.dashboardMonthly,
    feature_monthly: calc.featureRecurringMonthly,
    optional_care_plan: calc.carePlan,
    care_plan_monthly: calc.carePlanMonthly,
    analytics_tracking: calc.analyticsTracking,
    analytics_monthly: calc.analyticsMonthly,
    build_estimate: calc.buildTotal,
    ongoing_monthly: calc.monthlyRecurringTotal,
    ongoing_quarterly: calc.quarterlyRecurringTotal,
    payment_schedule: calc.paymentSchedule,
    monthly_build_payment: calc.monthlyBuildPayment,
    monthly_combined_payment: calc.monthlyCombinedPayment,
    quarterly_build_payment: calc.quarterlyBuildPayment,
    quarterly_combined_payment: calc.quarterlyCombinedPayment,
    scheduled_build_total: calc.selectedBuildTotal,
    due_upfront_build: calc.dueUpfrontBuild,
    due_upfront_ongoing: calc.dueUpfrontOngoing,
    due_upfront_ongoing_period: calc.dueUpfrontOngoingPeriod,
    due_upfront: calc.dueUpfront,
    first_year_estimate: calc.selectedFirstYearTotal,
    custom_quote_needed: calc.customQuoteFeatures.length > 0,
    unpriced_items: calc.customQuoteFeatures.map((feature) => feature.name),
    unpriced_feature_ids: calc.customQuoteFeatures.map((feature) => feature.id),
    additional_requirements: input.notes.trim(),
    estimate_only: true,
    standard_hosting_included: true,
    hosting_notice: WEBSITE_CONFIGURATOR_CONFIG.hostingNotice,
    created_at: options.createdAt ?? new Date().toISOString(),
  };
}

export function formatEstimatePlainText(
  input: WebsiteEstimateSelectionInput,
  reference: string,
): string {
  const calc = calculateWebsiteEstimate(input);
  const explicitSet = new Set(calc.explicitFeatureIds);

  const scheduleLabel: Record<PaymentScheduleId, string> = {
    full:
      calc.monthlyRecurringTotal > 0
        ? `Pay in full (${formatCurrency(calc.dueUpfront)} due upfront: ${formatCurrency(calc.buildTotal)} build + ${formatCurrency(calc.monthlyRecurringTotal)} 1st month ongoing, then ${formatCurrency(calc.monthlyRecurringTotal)}/mo)`
        : `Pay in full (${formatCurrency(calc.buildTotal)} due upfront)`,
    monthly: `Monthly for 12 months (${formatCurrency(calc.monthlyCombinedPayment)} due upfront / per month during year 1, then ${formatCurrency(calc.monthlyRecurringTotal)}/mo)`,
    quarterly: `Quarterly for 4 quarters (${formatCurrency(calc.quarterlyCombinedPayment)} due upfront / per quarter during year 1, then ${formatCurrency(calc.quarterlyRecurringTotal)}/quarter)`,
  };

  const lines: string[] = [
    "YOUR SITE SOLUTION — WEBSITE ESTIMATE (NON-BINDING)",
    `Reference: ${reference}`,
    `Category: ${calc.category?.name ?? "Not selected"}`,
    `Website size: ${calc.sizeLabel}${calc.extraPages > 0 ? ` + ${calc.extraPages} extra ${calc.extraPages === 1 ? "page" : "pages"}` : ""}`,
    `Standard contact form: ${calc.contactForm ? "Included (free)" : "Not requested"}`,
    "",
    "Selected features:",
  ];

  if (calc.features.length === 0) {
    lines.push("• No additional features selected");
  } else {
    for (const feature of calc.features) {
      const autoLabel = explicitSet.has(feature.id) ? "" : " (auto-added prerequisite)";
      let priceText: string;
      if (isCustomQuoteFeature(feature)) {
        priceText = feature.priceRange
          ? `Custom quote (${formatCurrency(feature.priceRange[0])}–${formatCurrency(feature.priceRange[1])} review, excluded from total)`
          : "Custom quote (excluded from total)";
      } else if ((feature.price ?? 0) === 0 && (feature.monthlyPrice ?? 0) > 0) {
        priceText = `${formatCurrency(feature.monthlyPrice ?? 0)}/month`;
      } else if ((feature.price ?? 0) === 0 && feature.deps?.includes("admin")) {
        priceText = "Included with dashboard";
      } else if ((feature.price ?? 0) === 0) {
        priceText = "Included";
      } else if ((feature.monthlyPrice ?? 0) > 0) {
        priceText = `+${formatCurrency(feature.price ?? 0)} + ${formatCurrency(feature.monthlyPrice ?? 0)}/month`;
      } else {
        priceText = `+${formatCurrency(feature.price ?? 0)}`;
      }
      lines.push(`• ${feature.name}${autoLabel} — ${priceText}`);
    }
  }

  const upfrontBreakdown =
    calc.dueUpfrontOngoing > 0
      ? `${formatCurrency(calc.dueUpfront)} (${formatCurrency(calc.dueUpfrontBuild)} ${calc.paymentSchedule === "full" ? "build" : calc.paymentSchedule === "monthly" ? "1st monthly build payment" : "1st quarterly build payment"} + ${formatCurrency(calc.dueUpfrontOngoing)} 1st ${calc.dueUpfrontOngoingPeriod} ongoing)`
      : formatCurrency(calc.dueUpfront);

  lines.push(
    "",
    `Dashboard level: ${calc.dashboardLevel ? `${WEBSITE_CONFIGURATOR_CONFIG.dashboardTiers[calc.dashboardLevel].label} (${formatCurrency(calc.dashboardMonthly)}/mo)` : "None required ($0/mo)"}`,
    `Optional website care plan: ${calc.carePlan ? `Yes (${formatCurrency(calc.carePlanMonthly)}/mo)` : "No"}`,
    `Analytics and campaign tracking: ${calc.analyticsTracking ? `Yes (${formatCurrency(calc.analyticsMonthly)}/mo)` : "No"}`,
    "",
    `One-time build estimate: ${formatCurrency(calc.buildTotal)}${calc.customQuoteFeatures.length > 0 ? "+ (custom-quoted items excluded)" : ""}`,
    `Recurring monthly charges: ${formatCurrency(calc.monthlyRecurringTotal)}/month`,
    `Recurring quarterly charges: ${formatCurrency(calc.quarterlyRecurringTotal)}/quarter`,
    `Preferred payment schedule: ${scheduleLabel[calc.paymentSchedule]}`,
    `Estimated due upfront: ${upfrontBreakdown}${calc.customQuoteFeatures.length > 0 ? "+" : ""}`,
    `First-year combined estimate (all 12 months, not due all at once): ${formatCurrency(calc.selectedFirstYearTotal)}${calc.customQuoteFeatures.length > 0 ? "+" : ""}`,
  );

  if (calc.customQuoteFeatures.length > 0) {
    lines.push(
      `Items requiring a separate quote (not in total): ${calc.customQuoteFeatures.map((f) => f.name).join(", ")}`,
    );
  }

  lines.push(
    "",
    `Additional requirements: ${input.notes.trim() || "None supplied"}`,
    "",
    WEBSITE_CONFIGURATOR_CONFIG.paymentPlan.explanation,
    WEBSITE_CONFIGURATOR_CONFIG.hostingNotice,
    WEBSITE_CONFIGURATOR_CONFIG.nonBindingNotice,
  );

  return lines.join("\n");
}

export type ServerEstimateValidationResult =
  | { ok: true; estimate: WebsiteEstimatePayload }
  | { ok: false; error: string };

/**
 * Authoritative server-side validation and recalculation for `/api/lead`.
 * Never trusts client-provided totals, monthly fees, or dashboard tiers.
 */
export function validateAndRecomputeWebsiteEstimate(
  raw: unknown,
  context: {
    formType: "contact" | "demo";
  },
): ServerEstimateValidationResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Invalid website estimate data." };
  }

  const record = raw as Record<string, unknown>;

  const rawCategoryId = record.category_id;
  let category: WebsiteCategoryId | null = null;
  if (rawCategoryId !== undefined && rawCategoryId !== null && rawCategoryId !== "") {
    if (!isValidCategoryId(rawCategoryId)) {
      return { ok: false, error: "Invalid website category in estimate." };
    }
    category = rawCategoryId;
  }

  const rawSize = record.website_size;
  if (typeof rawSize !== "string" || !VALID_SIZES.has(rawSize as WebsiteSizeId)) {
    return { ok: false, error: "Invalid website size in estimate." };
  }
  const size = rawSize as WebsiteSizeId;

  const rawExtraPages = record.additional_pages;
  if (
    typeof rawExtraPages !== "number" ||
    !Number.isInteger(rawExtraPages) ||
    rawExtraPages < WEBSITE_CONFIGURATOR_CONFIG.additionalPage.min ||
    rawExtraPages > WEBSITE_CONFIGURATOR_CONFIG.additionalPage.max
  ) {
    return { ok: false, error: "Invalid additional page count in estimate." };
  }

  const rawContactForm = record.contact_form;
  if (typeof rawContactForm !== "boolean") {
    return { ok: false, error: "Invalid contact form selection in estimate." };
  }

  const rawFeatureIds = record.selected_feature_ids;
  if (!Array.isArray(rawFeatureIds) || rawFeatureIds.length > WEBSITE_CONFIGURATOR_CONFIG.features.length) {
    return { ok: false, error: "Invalid feature list in estimate." };
  }

  const validatedFeatureIds: string[] = [];
  for (const item of rawFeatureIds) {
    if (!isValidFeatureId(item)) {
      return { ok: false, error: "An unrecognized feature was included in the estimate." };
    }
    validatedFeatureIds.push(item);
  }

  const rawCarePlan = record.optional_care_plan;
  if (typeof rawCarePlan !== "boolean") {
    return { ok: false, error: "Invalid website care plan selection in estimate." };
  }

  const rawSchedule = record.payment_schedule;
  if (
    typeof rawSchedule !== "string" ||
    !VALID_SCHEDULES.has(rawSchedule as PaymentScheduleId)
  ) {
    return { ok: false, error: "Invalid payment schedule in estimate." };
  }
  const paymentSchedule = rawSchedule as PaymentScheduleId;

  const rawNotes = record.additional_requirements;
  let notes = "";
  if (rawNotes !== undefined && rawNotes !== null) {
    if (typeof rawNotes !== "string" || rawNotes.length > 2000) {
      return { ok: false, error: "Additional estimate requirements are too long." };
    }
    notes = rawNotes.trim();
  }

  const rawReference = record.estimate_reference;
  let reference = generateEstimateReference();
  if (typeof rawReference === "string" && REFERENCE_PATTERN.test(rawReference.trim())) {
    reference = rawReference.trim();
  }

  const fallbackOriginatingPage: OriginatingPage =
    context.formType === "demo" ? "/free-demo" : "/contact";
  const rawOriginating = record.originating_page;
  const originatingPage: OriginatingPage =
    typeof rawOriginating === "string" &&
    VALID_ORIGINATING_PAGES.has(rawOriginating as OriginatingPage)
      ? (rawOriginating as OriginatingPage)
      : fallbackOriginatingPage;

  const source: EstimateSource =
    context.formType === "demo" ? "free_demo" : "contact";

  const estimate = buildWebsiteEstimatePayload(
    {
      category,
      size,
      extraPages: rawExtraPages,
      contactForm: rawContactForm,
      selectedFeatureIds: validatedFeatureIds,
      carePlan: rawCarePlan,
      paymentSchedule,
      notes,
    },
    {
      reference,
      source,
      originatingPage,
    },
  );

  return { ok: true, estimate };
}
