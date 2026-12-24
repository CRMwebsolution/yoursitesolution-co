"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Globe,
  Info,
  Minus,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trophy,
  Truck,
  Users,
  Wrench,
} from "lucide-react";
import {
  FEATURE_MAP,
  VISIBLE_BASE_SIZES,
  VISIBLE_CATEGORIES,
  WEBSITE_CONFIGURATOR_CONFIG,
  type CalculatorFeature,
  type CategoryIconId,
  type PaymentScheduleId,
  type WebsiteCategoryId,
  type WebsiteSizeId,
} from "@/config/website-configurator";
import {
  calculateWebsiteEstimate,
  clampExtraPages,
  formatCurrency,
  formatEstimatePlainText,
  getCategoryFeaturePartition,
  getRequiringFeatureNames,
  isCustomQuoteFeature,
  type OriginatingPage,
} from "@/lib/website-estimator";
import {
  clearStoredEstimate,
  createDefaultConfiguratorState,
  getServerEstimateSnapshot,
  getStoredEstimateSnapshot,
  saveStoredEstimate,
  selectionFromState,
  subscribeToEstimateStorage,
  type StoredConfiguratorState,
} from "@/lib/website-estimate-storage";

const STEP_ITEMS = [
  { index: 0, number: "01", label: "Category", fullLabel: "Website category" },
  { index: 1, number: "02", label: "Size", fullLabel: "Website size" },
  { index: 2, number: "03", label: "Features", fullLabel: "Features" },
  { index: 3, number: "04", label: "Management", fullLabel: "Website management" },
  { index: 4, number: "05", label: "Estimate", fullLabel: "Estimated price & payment" },
] as const;

const SERVER_FALLBACK_STATE: StoredConfiguratorState = {
  step: 0,
  category: null,
  size: "business",
  extraPages: 0,
  contactForm: true,
  selectedFeatureIds: [],
  showMoreFeatures: false,
  carePlan: false,
  paymentSchedule: "full",
  notes: "",
  reference: "YSS-ESTIMATE",
  originatingPage: "/pricing",
  attachedToForms: false,
};

function CategoryIcon({ icon }: { icon: CategoryIconId }) {
  switch (icon) {
    case "wrench":
      return <Wrench aria-hidden="true" />;
    case "truck":
      return <Truck aria-hidden="true" />;
    case "trophy":
      return <Trophy aria-hidden="true" />;
    case "shopping-bag":
      return <ShoppingBag aria-hidden="true" />;
    case "bed-double":
      return <BedDouble aria-hidden="true" />;
    case "users":
      return <Users aria-hidden="true" />;
    case "globe":
      return <Globe aria-hidden="true" />;
    case "sparkles":
      return <Sparkles aria-hidden="true" />;
  }
}

function getFeaturePriceDisplay(feature: CalculatorFeature): {
  label: string;
  isCustom: boolean;
} {
  if (isCustomQuoteFeature(feature)) {
    if (feature.priceRange) {
      return {
        label: `${formatCurrency(feature.priceRange[0])}–${formatCurrency(feature.priceRange[1])} (review)`,
        isCustom: true,
      };
    }
    return { label: "Custom quote", isCustom: true };
  }
  const buildPrice = feature.price ?? 0;
  const monthlyPrice = feature.monthlyPrice ?? 0;
  if (buildPrice === 0 && monthlyPrice > 0) {
    return { label: `${formatCurrency(monthlyPrice)}/mo`, isCustom: false };
  }
  if (buildPrice > 0 && monthlyPrice > 0) {
    return {
      label: `+${formatCurrency(buildPrice)} + ${formatCurrency(monthlyPrice)}/mo`,
      isCustom: false,
    };
  }
  if (buildPrice === 0) {
    return {
      label: feature.deps?.includes("admin") ? "With dashboard" : "Included",
      isCustom: false,
    };
  }
  return { label: `+${formatCurrency(buildPrice)}`, isCustom: false };
}

export function WebsiteConfigurator() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const workspaceRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLElement>(null);

  const returnParam = searchParams.get("return");
  const returnTarget: "demo" | "contact" | null =
    returnParam === "demo" || returnParam === "contact" ? returnParam : null;

  const urlOriginatingPage: OriginatingPage =
    returnTarget === "demo"
      ? "/free-demo"
      : returnTarget === "contact"
        ? "/contact"
        : "/pricing";

  const storedEnvelope = useSyncExternalStore(
    subscribeToEstimateStorage,
    getStoredEstimateSnapshot,
    getServerEstimateSnapshot,
  );

  // Use a local fallback state only before a first interaction creates a stored entry.
  const [ephemeralState, setEphemeralState] = useState<StoredConfiguratorState>(
    SERVER_FALLBACK_STATE,
  );
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [copyFallbackText, setCopyFallbackText] = useState<string | null>(null);

  const state: StoredConfiguratorState = useMemo(() => {
    const base = storedEnvelope?.state ?? ephemeralState;
    if (returnTarget && base.originatingPage !== urlOriginatingPage) {
      return { ...base, originatingPage: urlOriginatingPage };
    }
    return base;
  }, [ephemeralState, returnTarget, storedEnvelope, urlOriginatingPage]);

  const selectionInput = useMemo(() => selectionFromState(state), [state]);
  const estimate = useMemo(
    () => calculateWebsiteEstimate(selectionInput),
    [selectionInput],
  );
  const resolvedSet = useMemo(
    () => new Set(estimate.resolvedFeatureIds),
    [estimate.resolvedFeatureIds],
  );
  const featurePartition = useMemo(
    () => getCategoryFeaturePartition(state.category),
    [state.category],
  );

  const analyticsFeature = FEATURE_MAP[WEBSITE_CONFIGURATOR_CONFIG.analyticsFeatureId];
  const adminFeature = FEATURE_MAP["admin"];

  function commitState(
    updater: (current: StoredConfiguratorState) => StoredConfiguratorState,
    options?: { attach?: boolean },
  ) {
    const currentBase =
      storedEnvelope?.state ??
      createDefaultConfiguratorState(urlOriginatingPage);
    const syncedCurrent: StoredConfiguratorState = returnTarget
      ? { ...currentBase, originatingPage: urlOriginatingPage }
      : currentBase;
    const nextRaw = updater(syncedCurrent);
    const nextState: StoredConfiguratorState = {
      ...nextRaw,
      attachedToForms:
        options?.attach !== undefined
          ? options.attach
          : nextRaw.step === 4
            ? true
            : nextRaw.attachedToForms,
    };
    setEphemeralState(nextState);
    saveStoredEstimate(nextState, "configurator", false);
  }

  function handleSelectCategory(categoryId: WebsiteCategoryId) {
    setConfirmingReset(false);
    commitState((current) => ({
      ...current,
      category: categoryId,
      showMoreFeatures: false,
    }));
  }

  function handleSelectSize(sizeId: WebsiteSizeId) {
    commitState((current) => ({
      ...current,
      size: sizeId,
    }));
  }

  function handleChangeExtraPages(nextValue: number) {
    const clamped = clampExtraPages(nextValue);
    commitState((current) => ({
      ...current,
      extraPages: clamped,
    }));
  }

  function handleToggleContactForm(checked: boolean) {
    commitState((current) => ({
      ...current,
      contactForm: checked,
      selectedFeatureIds: checked
        ? current.selectedFeatureIds
        : current.selectedFeatureIds.filter(
            (id) => !FEATURE_MAP[id]?.requiresContactForm,
          ),
    }));
  }

  function handleToggleFeature(featureId: string, checked: boolean) {
    commitState((current) => {
      const currentSelected = current.selectedFeatureIds;
      if (checked) {
        const nextSelected = currentSelected.includes(featureId)
          ? currentSelected
          : [...currentSelected, featureId];
        const needsContact = Boolean(FEATURE_MAP[featureId]?.requiresContactForm);
        return {
          ...current,
          selectedFeatureIds: nextSelected,
          contactForm: needsContact ? true : current.contactForm,
        };
      }
      const requiredBy = getRequiringFeatureNames(featureId, currentSelected);
      if (requiredBy.length > 0) return current;
      return {
        ...current,
        selectedFeatureIds: currentSelected.filter((id) => id !== featureId),
      };
    });
  }

  function handleToggleMoreFeatures() {
    commitState((current) => ({
      ...current,
      showMoreFeatures: !current.showMoreFeatures,
    }));
  }

  function handleChangeNotes(notes: string) {
    commitState((current) => ({
      ...current,
      notes: notes.slice(0, 2000),
    }));
  }

  function handleToggleCarePlan(checked: boolean) {
    commitState((current) => ({
      ...current,
      carePlan: checked,
    }));
  }

  function handleSelectPayment(schedule: PaymentScheduleId) {
    commitState((current) => ({
      ...current,
      paymentSchedule: schedule,
    }));
  }

  function handleGoToStep(stepIndex: number) {
    if (stepIndex > 0 && !state.category) return;
    const bounded = Math.max(0, Math.min(4, stepIndex));
    setConfirmingReset(false);
    setCopyFallbackText(null);
    commitState(
      (current) => ({
        ...current,
        step: bounded,
      }),
      { attach: bounded === 4 ? true : undefined },
    );
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleResetConfirm() {
    clearStoredEstimate();
    const fresh = createDefaultConfiguratorState(urlOriginatingPage);
    setEphemeralState(fresh);
    saveStoredEstimate(fresh, "configurator", false);
    setConfirmingReset(false);
    setToastMessage("Estimate cleared. You can start fresh below.");
    setCopyFallbackText(null);
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleCopyEstimate() {
    let activeState = state;
    if (!storedEnvelope?.state) {
      activeState = {
        ...createDefaultConfiguratorState(urlOriginatingPage),
        ...state,
        reference: createDefaultConfiguratorState(urlOriginatingPage).reference,
      };
      setEphemeralState(activeState);
      saveStoredEstimate(activeState, "configurator", false);
    }
    const text = formatEstimatePlainText(
      selectionFromState(activeState),
      activeState.reference,
    );
    void (async () => {
      try {
        await navigator.clipboard.writeText(text);
        setCopyFallbackText(null);
        setToastMessage("Estimate copied to your clipboard.");
      } catch {
        setCopyFallbackText(text);
        setToastMessage("Copy the estimate text from the box below.");
      }
    })();
  }

  function handlePrintEstimate() {
    window.print();
  }

  function handleHandoff(destination: "demo" | "contact") {
    const source = destination === "demo" ? "free_demo" : "contact";
    const nextState: StoredConfiguratorState = {
      ...(storedEnvelope?.state ?? createDefaultConfiguratorState(urlOriginatingPage)),
      ...state,
      step: 4,
      originatingPage: returnTarget ? urlOriginatingPage : state.originatingPage,
      attachedToForms: true,
    };
    setEphemeralState(nextState);
    saveStoredEstimate(nextState, source, true);

    const targetHref =
      destination === "demo"
        ? `${WEBSITE_CONFIGURATOR_CONFIG.routes.demo}#lead-form`
        : `${WEBSITE_CONFIGURATOR_CONFIG.routes.contact}#lead-form`;
    router.push(targetHref);
  }

  const hiddenSelectedCount = useMemo(() => {
    const recommendedIds = new Set(featurePartition.recommended.map((f) => f.id));
    return estimate.resolvedFeatureIds.filter((id) => !recommendedIds.has(id)).length;
  }, [estimate.resolvedFeatureIds, featurePartition.recommended]);

  function renderFeatureRow(feature: CalculatorFeature) {
    const isChecked = resolvedSet.has(feature.id);
    const requiringNames = getRequiringFeatureNames(
      feature.id,
      state.selectedFeatureIds,
    );
    const isRequired = requiringNames.length > 0;
    const priceDisplay = getFeaturePriceDisplay(feature);
    const dashboardBadge =
      feature.dashboard === "advanced"
        ? "Advanced dashboard"
        : feature.dashboard === "basic"
          ? "Basic dashboard"
          : null;

    return (
      <label
        key={feature.id}
        className={`cfg-feature${isChecked ? " is-selected" : ""}${isRequired ? " is-required" : ""}`}
      >
        <input
          type="checkbox"
          checked={isChecked}
          disabled={isRequired}
          onChange={(event) =>
            handleToggleFeature(feature.id, event.target.checked)
          }
        />
        <span className="cfg-feature-body">
          <strong className="cfg-feature-title">{feature.name}</strong>
          <span className="cfg-feature-scenario">{feature.scenario}</span>
          {feature.note ? (
            <span className="cfg-feature-note">{feature.note}</span>
          ) : null}
          {isRequired ? (
            <span className="cfg-feature-prereq">
              Automatically added because {requiringNames.join(" and ")}{" "}
              {requiringNames.length === 1 ? "requires" : "require"} it. Any
              listed charge is included in your total.
            </span>
          ) : null}
        </span>
        <span
          className={`cfg-feature-price${priceDisplay.isCustom ? " is-custom" : ""}`}
        >
          <span>{priceDisplay.label}</span>
          {dashboardBadge ? (
            <span className="cfg-feature-tier">{dashboardBadge}</span>
          ) : null}
        </span>
      </label>
    );
  }

  const upfrontSubLabel =
    state.paymentSchedule === "full"
      ? estimate.monthlyRecurringTotal > 0
        ? `Build (${formatCurrency(estimate.buildTotal)}) + 1st month ongoing (${formatCurrency(estimate.monthlyRecurringTotal)})`
        : "100% of estimated build"
      : state.paymentSchedule === "monthly"
        ? estimate.monthlyRecurringTotal > 0
          ? `1st build payment (${formatCurrency(estimate.monthlyBuildPayment)}) + 1st month ongoing (${formatCurrency(estimate.monthlyRecurringTotal)})`
          : "1st of 12 monthly build payments"
        : estimate.quarterlyRecurringTotal > 0
          ? `1st quarterly build (${formatCurrency(estimate.quarterlyBuildPayment)}) + 1st quarter ongoing (${formatCurrency(estimate.quarterlyRecurringTotal)})`
          : "1st of 4 quarterly build payments";

  const paymentOptions = [
    {
      id: "full" as const,
      title: "Pay in full",
      amount: formatCurrency(estimate.buildTotal + estimate.monthlyRecurringTotal),
      unit: estimate.monthlyRecurringTotal > 0 ? " due upfront" : " one-time",
      description:
        estimate.monthlyRecurringTotal > 0
          ? `100% of build (${formatCurrency(estimate.buildTotal)}) + 1st month of ongoing services (${formatCurrency(estimate.monthlyRecurringTotal)}) due upfront, then ${formatCurrency(estimate.monthlyRecurringTotal)}/month (${formatCurrency(estimate.quarterlyRecurringTotal)}/quarter if billed quarterly).`
          : "100% of the estimated build cost upfront. No monthly or quarterly build payments.",
    },
    {
      id: "monthly" as const,
      title: "Monthly payments",
      amount: formatCurrency(estimate.monthlyCombinedPayment),
      unit: " /month",
      description:
        estimate.monthlyRecurringTotal > 0
          ? `${formatCurrency(estimate.monthlyCombinedPayment)} due upfront (${formatCurrency(estimate.monthlyBuildPayment)} 1st build payment + ${formatCurrency(estimate.monthlyRecurringTotal)} 1st month ongoing), 12 monthly payments total, then ${formatCurrency(estimate.monthlyRecurringTotal)}/month.`
          : `${formatCurrency(estimate.monthlyBuildPayment)} due upfront (1st of 12 monthly payments, ${formatCurrency(estimate.scheduledBuildTotal)} total build), then $0/month.`,
    },
    {
      id: "quarterly" as const,
      title: "Quarterly payments",
      amount: formatCurrency(estimate.quarterlyCombinedPayment),
      unit: " /quarter",
      description:
        estimate.quarterlyRecurringTotal > 0
          ? `${formatCurrency(estimate.quarterlyCombinedPayment)} due upfront (${formatCurrency(estimate.quarterlyBuildPayment)} 1st quarterly build + ${formatCurrency(estimate.quarterlyRecurringTotal)} 1st quarter ongoing), 4 quarterly payments total, then ${formatCurrency(estimate.quarterlyRecurringTotal)}/quarter.`
          : `${formatCurrency(estimate.quarterlyBuildPayment)} due upfront (1st of 4 quarterly payments, ${formatCurrency(estimate.scheduledBuildTotal)} total build), then $0/quarter.`,
    },
  ];

  const primaryCtaLabel =
    returnTarget === "demo"
      ? "Return to free demo"
      : returnTarget === "contact"
        ? "Return to contact form"
        : "Request a free demo";

  const secondaryCtaLabel =
    returnTarget === "contact"
      ? "Request a free demo"
      : "Send project details";

  const primaryDestination: "demo" | "contact" =
    returnTarget === "contact" ? "contact" : "demo";
  const secondaryDestination: "demo" | "contact" =
    returnTarget === "contact" ? "demo" : "contact";

  const selectedCategoryName = estimate.category?.name ?? "Website";

  return (
    <div className="cfg-root">
      {returnTarget ? (
        <div className="shell">
          <div className="cfg-return-banner" role="status">
            <Info aria-hidden="true" />
            <p>
              {returnTarget === "demo"
                ? "Your free demo request form details are saved in this browser. Build your estimate below, then return to attach it to your request."
                : "Your project request form details are saved in this browser. Build your estimate below, then return to attach it to your request."}
            </p>
            <button
              type="button"
              className="cfg-inline-link"
              onClick={() =>
                router.push(
                  returnTarget === "demo"
                    ? `${WEBSITE_CONFIGURATOR_CONFIG.routes.demo}#lead-form`
                    : `${WEBSITE_CONFIGURATOR_CONFIG.routes.contact}#lead-form`,
                )
              }
            >
              Back without estimate
            </button>
          </div>
        </div>
      ) : null}

      <div className="shell cfg-layout">
        <div className="cfg-workspace" ref={workspaceRef}>
          <nav className="cfg-steps" aria-label="Estimate steps">
            {STEP_ITEMS.map((item) => {
              const isActive = state.step === item.index;
              const isCompleted = state.step > item.index && Boolean(state.category);
              const isDisabled = item.index > 0 && !state.category;
              return (
                <button
                  key={item.index}
                  type="button"
                  className={`cfg-step${isActive ? " is-active" : ""}${isCompleted ? " is-done" : ""}`}
                  disabled={isDisabled}
                  aria-current={isActive ? "step" : undefined}
                  onClick={() => handleGoToStep(item.index)}
                >
                  <span className="cfg-step-num">{item.number}</span>
                  <span className="cfg-step-label">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="cfg-pane">
            {/* Print header shown only when printing */}
            <div className="cfg-print-header">
              <p className="cfg-print-brand">Your Site Solution</p>
              <p className="cfg-print-meta">
                Website Estimate · Reference {state.reference} · Non-binding estimate
              </p>
            </div>

            {state.step === 0 ? (
              <section aria-labelledby="cfg-step-0-heading">
                <p className="cfg-step-eyebrow">Step 1 of 5</p>
                <h2 id="cfg-step-0-heading">What type of website do you need?</h2>
                <p className="cfg-sub">
                  Choose the closest match for your business. You can still add
                  features from any other category in Step 3.
                </p>
                <div className="cfg-tiles">
                  {VISIBLE_CATEGORIES.map((category) => {
                    const isSelected = state.category === category.id;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        className={`cfg-tile${isSelected ? " is-selected" : ""}`}
                        aria-pressed={isSelected}
                        onClick={() => handleSelectCategory(category.id)}
                      >
                        <span className="cfg-tile-icon">
                          <CategoryIcon icon={category.icon} />
                        </span>
                        <strong className="cfg-tile-title">{category.name}</strong>
                        <span className="cfg-tile-desc">{category.description}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {state.step === 1 ? (
              <section aria-labelledby="cfg-step-1-heading">
                <p className="cfg-step-eyebrow">Step 2 of 5</p>
                <h2 id="cfg-step-1-heading">How large is your website?</h2>
                <p className="cfg-sub">
                  Start with the page count you expect to need. You will choose
                  website features in the next step.
                </p>
                <div className="cfg-tiles">
                  {VISIBLE_BASE_SIZES.map((option) => {
                    const isSelected = state.size === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        className={`cfg-tile cfg-tile-size${isSelected ? " is-selected" : ""}`}
                        aria-pressed={isSelected}
                        onClick={() => handleSelectSize(option.id)}
                      >
                        <strong className="cfg-tile-title">{option.title}</strong>
                        <span className="cfg-tile-desc">{option.description}</span>
                        <span className="cfg-tile-price">
                          {formatCurrency(option.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="cfg-panel">
                  <h3>Additional pages</h3>
                  <p>{WEBSITE_CONFIGURATOR_CONFIG.additionalPage.description}</p>
                  <div className="cfg-stepper-row">
                    <label htmlFor="cfg-extra-pages">
                      {WEBSITE_CONFIGURATOR_CONFIG.additionalPage.label} ·{" "}
                      {formatCurrency(
                        WEBSITE_CONFIGURATOR_CONFIG.additionalPage.price,
                      )}{" "}
                      each
                    </label>
                    <div className="cfg-stepper">
                      <button
                        type="button"
                        className="cfg-stepper-btn"
                        aria-label="Decrease additional pages"
                        disabled={
                          state.extraPages <=
                          WEBSITE_CONFIGURATOR_CONFIG.additionalPage.min
                        }
                        onClick={() =>
                          handleChangeExtraPages(state.extraPages - 1)
                        }
                      >
                        <Minus aria-hidden="true" />
                      </button>
                      <input
                        id="cfg-extra-pages"
                        type="number"
                        inputMode="numeric"
                        min={WEBSITE_CONFIGURATOR_CONFIG.additionalPage.min}
                        max={WEBSITE_CONFIGURATOR_CONFIG.additionalPage.max}
                        value={state.extraPages}
                        onChange={(event) =>
                          handleChangeExtraPages(Number(event.target.value))
                        }
                      />
                      <button
                        type="button"
                        className="cfg-stepper-btn"
                        aria-label="Increase additional pages"
                        disabled={
                          state.extraPages >=
                          WEBSITE_CONFIGURATOR_CONFIG.additionalPage.max
                        }
                        onClick={() =>
                          handleChangeExtraPages(state.extraPages + 1)
                        }
                      >
                        <Plus aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="cfg-panel">
                  <h3>Included with every website</h3>
                  <ul className="cfg-inclusions">
                    {WEBSITE_CONFIGURATOR_CONFIG.standardInclusions.map((item) => (
                      <li key={item}>
                        <Check aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <hr className="cfg-divider" />
                  <label className="cfg-checkbox-card">
                    <input
                      type="checkbox"
                      checked={state.contactForm}
                      onChange={(event) =>
                        handleToggleContactForm(event.target.checked)
                      }
                    />
                    <span>
                      <strong>
                        {WEBSITE_CONFIGURATOR_CONFIG.contactFormIncluded.label}
                      </strong>
                      <span className="cfg-feature-scenario">
                        {WEBSITE_CONFIGURATOR_CONFIG.contactFormIncluded.scenario}
                      </span>
                      <span className="cfg-feature-note">
                        {WEBSITE_CONFIGURATOR_CONFIG.contactFormIncluded.note}
                      </span>
                    </span>
                  </label>
                </div>
              </section>
            ) : null}

            {state.step === 2 ? (
              <section aria-labelledby="cfg-step-2-heading">
                <p className="cfg-step-eyebrow">Step 3 of 5</p>
                <h2 id="cfg-step-2-heading">
                  What would you like your website to do?
                </h2>
                <p className="cfg-sub">
                  Recommended features for{" "}
                  <strong>{selectedCategoryName.toLowerCase()}</strong>. Select
                  only what you need — shared prerequisites are added
                  automatically and counted once.
                </p>

                <div className="cfg-group-heading">
                  <h3>Recommended for {selectedCategoryName.toLowerCase()}</h3>
                  <small>{featurePartition.recommended.length} options</small>
                </div>
                <div className="cfg-feature-list">
                  {featurePartition.recommended.map(renderFeatureRow)}
                </div>

                <button
                  type="button"
                  className="cfg-more-btn"
                  aria-expanded={state.showMoreFeatures}
                  onClick={handleToggleMoreFeatures}
                >
                  <span>
                    {state.showMoreFeatures
                      ? "Hide additional features"
                      : "Don't see what you like? Click here for more features"}
                  </span>
                  {state.showMoreFeatures ? (
                    <ChevronUp aria-hidden="true" />
                  ) : (
                    <ChevronDown aria-hidden="true" />
                  )}
                </button>

                {!state.showMoreFeatures && hiddenSelectedCount > 0 ? (
                  <p className="cfg-preserved-note">
                    {hiddenSelectedCount} selected additional{" "}
                    {hiddenSelectedCount === 1 ? "feature is" : "features are"}{" "}
                    still included in your estimate while this list is collapsed.
                  </p>
                ) : null}

                {state.showMoreFeatures ? (
                  <div className="cfg-more-groups">
                    {featurePartition.additionalByGroup.map((group) => (
                      <div key={group.group} className="cfg-group-block">
                        <div className="cfg-group-heading">
                          <h3>{group.group}</h3>
                          <small>{group.features.length} options</small>
                        </div>
                        <div className="cfg-feature-list">
                          {group.features.map(renderFeatureRow)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="cfg-notes-field">
                  <label htmlFor="cfg-additional-notes">
                    Anything else you want your website to do?
                  </label>
                  <textarea
                    id="cfg-additional-notes"
                    rows={4}
                    maxLength={2000}
                    placeholder="Describe any specific workflows, integrations, or project requests in plain English…"
                    value={state.notes}
                    onChange={(event) => handleChangeNotes(event.target.value)}
                  />
                </div>
              </section>
            ) : null}

            {state.step === 3 ? (
              <section aria-labelledby="cfg-step-3-heading">
                <p className="cfg-step-eyebrow">Step 4 of 5</p>
                <h2 id="cfg-step-3-heading">How will you manage your website?</h2>
                <p className="cfg-sub">
                  Your feature selections automatically determine the dashboard
                  level needed. You are only ever charged for the highest
                  required dashboard tier, never both.
                </p>

                <div className="cfg-panel cfg-dashboard-card">
                  <div className="cfg-dashboard-head">
                    <div>
                      <span className="cfg-pill">
                        {estimate.dashboardLevel
                          ? "Required by selected features"
                          : "No dashboard required"}
                      </span>
                      <h3>
                        {estimate.dashboardLevel
                          ? WEBSITE_CONFIGURATOR_CONFIG.dashboardTiers[
                              estimate.dashboardLevel
                            ].label
                          : "No admin dashboard required"}
                      </h3>
                    </div>
                    <div className="cfg-dashboard-price">
                      <strong>{formatCurrency(estimate.dashboardMonthly)}</strong>
                      <span>/month</span>
                    </div>
                  </div>
                  <p>
                    {estimate.dashboardLevel
                      ? WEBSITE_CONFIGURATOR_CONFIG.dashboardTiers[
                          estimate.dashboardLevel
                        ].description
                      : "You can reach out whenever you want updates (quoted as needed), add the optional care plan below, or add an editable dashboard to make updates yourself."}
                  </p>
                </div>

                {!estimate.dashboardLevel && adminFeature ? (
                  <div className="cfg-group-block">
                    <div className="cfg-group-heading">
                      <h3>Want to edit your own website?</h3>
                    </div>
                    <div className="cfg-feature-list">
                      {renderFeatureRow(adminFeature)}
                    </div>
                  </div>
                ) : null}

                <div className="cfg-group-heading">
                  <h3>Optional ongoing services</h3>
                </div>
                <div className="cfg-feature-list">
                  <label
                    className={`cfg-feature${state.carePlan ? " is-selected" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={state.carePlan}
                      onChange={(event) =>
                        handleToggleCarePlan(event.target.checked)
                      }
                    />
                    <span className="cfg-feature-body">
                      <strong className="cfg-feature-title">
                        {WEBSITE_CONFIGURATOR_CONFIG.carePlan.name}
                      </strong>
                      <span className="cfg-feature-scenario">
                        {WEBSITE_CONFIGURATOR_CONFIG.carePlan.scenario}
                      </span>
                      <span className="cfg-feature-note">
                        {WEBSITE_CONFIGURATOR_CONFIG.carePlan.note}
                      </span>
                    </span>
                    <span className="cfg-feature-price">
                      <span>
                        +{formatCurrency(WEBSITE_CONFIGURATOR_CONFIG.carePlan.monthlyPrice)}
                        /mo
                      </span>
                    </span>
                  </label>

                  {analyticsFeature ? renderFeatureRow(analyticsFeature) : null}
                </div>

                <div className="cfg-panel cfg-hosting-panel">
                  <h3>Hosting</h3>
                  <p>{WEBSITE_CONFIGURATOR_CONFIG.hostingNotice}</p>
                </div>
              </section>
            ) : null}

            {state.step === 4 ? (
              <section aria-labelledby="cfg-step-4-heading">
                <p className="cfg-step-eyebrow">Step 5 of 5</p>
                <div className="cfg-review-top">
                  <div>
                    <h2 id="cfg-step-4-heading">
                      Estimated price &amp; payment options
                    </h2>
                    <p className="cfg-sub">
                      Choose your preferred payment schedule, then continue to
                      send your project request or free demo request.
                    </p>
                  </div>
                  <div className="cfg-ref-badge">
                    <span>Estimate reference</span>
                    <strong>{state.reference}</strong>
                  </div>
                </div>

                <div className="cfg-nonbinding-banner" role="note">
                  <Info aria-hidden="true" />
                  <p>{WEBSITE_CONFIGURATOR_CONFIG.nonBindingNotice}</p>
                </div>

                <div className="cfg-panel cfg-review-summary">
                  <div className="cfg-review-head">
                    <div>
                      <h3>{selectedCategoryName}</h3>
                      <p>
                        {estimate.sizeLabel}
                        {estimate.extraPages > 0
                          ? ` + ${estimate.extraPages} extra ${estimate.extraPages === 1 ? "page" : "pages"}`
                          : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="cfg-small-btn"
                      onClick={() => handleGoToStep(2)}
                    >
                      <Pencil aria-hidden="true" />
                      Edit selections
                    </button>
                  </div>

                  <ul className="cfg-review-list">
                    <li>
                      <span>Standard hosting, mobile-ready design, and basic SEO</span>
                      <strong>Included</strong>
                    </li>
                    <li>
                      <span>Standard contact form</span>
                      <strong>
                        {estimate.contactForm ? "Included (free)" : "Not requested"}
                      </strong>
                    </li>
                    {estimate.features.map((feature) => {
                      const isAutoAdded = estimate.autoAddedFeatureIds.includes(
                        feature.id,
                      );
                      const priceInfo = getFeaturePriceDisplay(feature);
                      return (
                        <li key={feature.id}>
                          <span>
                            {feature.name}
                            {isAutoAdded ? (
                              <em className="cfg-auto-tag"> (auto-added prerequisite)</em>
                            ) : null}
                          </span>
                          <strong className={priceInfo.isCustom ? "is-custom" : ""}>
                            {priceInfo.label}
                          </strong>
                        </li>
                      );
                    })}
                    {estimate.dashboardLevel ? (
                      <li>
                        <span>
                          {
                            WEBSITE_CONFIGURATOR_CONFIG.dashboardTiers[
                              estimate.dashboardLevel
                            ].label
                          }
                        </span>
                        <strong>{formatCurrency(estimate.dashboardMonthly)}/mo</strong>
                      </li>
                    ) : null}
                    {estimate.carePlan ? (
                      <li>
                        <span>{WEBSITE_CONFIGURATOR_CONFIG.carePlan.name}</span>
                        <strong>{formatCurrency(estimate.carePlanMonthly)}/mo</strong>
                      </li>
                    ) : null}
                  </ul>

                  {state.notes.trim() ? (
                    <div className="cfg-review-notes">
                      <span>Additional requirements</span>
                      <p>{state.notes.trim()}</p>
                    </div>
                  ) : null}
                </div>

                <fieldset className="cfg-payment-fieldset">
                  <legend>Choose how you prefer to pay</legend>
                  <div className="cfg-pay-grid">
                    {paymentOptions.map((option) => {
                      const isSelected = state.paymentSchedule === option.id;
                      return (
                        <label
                          key={option.id}
                          className={`cfg-pay-option${isSelected ? " is-selected" : ""}`}
                        >
                          <input
                            type="radio"
                            name="yss-payment-schedule"
                            value={option.id}
                            checked={isSelected}
                            onChange={() => handleSelectPayment(option.id)}
                          />
                          <span className="cfg-pay-copy">
                            <strong>{option.title}</strong>
                            <span>{option.description}</span>
                          </span>
                          <span className="cfg-pay-amount">
                            <strong>{option.amount}</strong>
                            <small>{option.unit}</small>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <p className="cfg-payment-note">
                  {WEBSITE_CONFIGURATOR_CONFIG.paymentPlan.explanation}
                </p>

                <div className="cfg-totals-grid" aria-label="Estimate totals breakdown">
                  <div className="is-highlight cfg-total-wide">
                    <span>Estimated due upfront</span>
                    <strong>
                      {formatCurrency(estimate.dueUpfront)}
                      {estimate.customQuoteFeatures.length > 0 ? "+" : ""}
                    </strong>
                    <small>{upfrontSubLabel}</small>
                  </div>
                  <div>
                    <span>One-time build price</span>
                    <strong>
                      {formatCurrency(estimate.buildTotal)}
                      {estimate.customQuoteFeatures.length > 0 ? "+" : ""}
                    </strong>
                  </div>
                  <div>
                    <span>Recurring monthly charges</span>
                    <strong>{formatCurrency(estimate.monthlyRecurringTotal)}/mo</strong>
                  </div>
                  <div>
                    <span>Recurring quarterly charges</span>
                    <strong>
                      {formatCurrency(estimate.quarterlyRecurringTotal)}/qtr
                    </strong>
                  </div>
                  <div>
                    <span>
                      First-year combined total (all 12 months, not due all at once)
                    </span>
                    <strong>
                      {formatCurrency(estimate.selectedFirstYearTotal)}
                      {estimate.customQuoteFeatures.length > 0 ? "+" : ""}
                    </strong>
                  </div>
                </div>

                {estimate.customQuoteFeatures.length > 0 ? (
                  <div className="cfg-warning-box" role="alert">
                    <AlertTriangle aria-hidden="true" />
                    <div>
                      <strong>
                        Separate custom quote required (excluded from total)
                      </strong>
                      <p>
                        {estimate.customQuoteFeatures.length === 1
                          ? "1 selected feature requires"
                          : `${estimate.customQuoteFeatures.length} selected features require`}{" "}
                        a personalized review and{" "}
                        {estimate.customQuoteFeatures.length === 1 ? "is" : "are"}{" "}
                        NOT included in the dollar total above:{" "}
                        <strong>
                          {estimate.customQuoteFeatures
                            .map((feature) => feature.name)
                            .join(", ")}
                        </strong>
                        .
                      </p>
                    </div>
                  </div>
                ) : null}

                <div className="cfg-handoff-actions">
                  <button
                    type="button"
                    className="button"
                    onClick={() => handleHandoff(primaryDestination)}
                  >
                    {primaryCtaLabel}
                    <ArrowRight aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="button button-dark"
                    onClick={() => handleHandoff(secondaryDestination)}
                  >
                    {secondaryCtaLabel}
                    <ArrowRight aria-hidden="true" />
                  </button>
                </div>

                <div className="cfg-utility-actions">
                  <button
                    type="button"
                    className="cfg-small-btn"
                    onClick={handleCopyEstimate}
                  >
                    <Copy aria-hidden="true" />
                    Copy estimate
                  </button>
                  <button
                    type="button"
                    className="cfg-small-btn"
                    onClick={handlePrintEstimate}
                  >
                    <Printer aria-hidden="true" />
                    Print estimate
                  </button>
                  <button
                    type="button"
                    className="cfg-small-btn"
                    onClick={() => handleGoToStep(0)}
                  >
                    <Pencil aria-hidden="true" />
                    Edit from Step 1
                  </button>
                  <button
                    type="button"
                    className="cfg-small-btn"
                    onClick={() => setConfirmingReset(true)}
                  >
                    <RotateCcw aria-hidden="true" />
                    Start over
                  </button>
                </div>

                {toastMessage ? (
                  <p className="cfg-toast" role="status" aria-live="polite">
                    {toastMessage}
                  </p>
                ) : null}

                {copyFallbackText ? (
                  <pre className="cfg-copy-fallback">{copyFallbackText}</pre>
                ) : null}
              </section>
            ) : null}
          </div>

          <div className="cfg-nav">
            <button
              type="button"
              className="button button-outline cfg-nav-btn"
              disabled={state.step === 0}
              onClick={() => handleGoToStep(state.step - 1)}
            >
              <ArrowLeft aria-hidden="true" />
              Back
            </button>

            {state.step < 4 ? (
              <button
                type="button"
                className="button cfg-nav-btn"
                disabled={state.step === 0 && !state.category}
                onClick={() => handleGoToStep(state.step + 1)}
              >
                {state.step === 3 ? "Review estimate" : "Continue"}
                <ArrowRight aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="button cfg-nav-btn"
                onClick={() => handleHandoff(primaryDestination)}
              >
                {primaryCtaLabel}
                <ArrowRight aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <aside
          className="cfg-summary"
          ref={summaryRef}
          aria-label="Running website estimate"
        >
          <div className="cfg-summary-topline">
            <span>Running estimate</span>
            <span className="cfg-summary-ref">
              {storedEnvelope?.state ? state.reference : "Draft"}
            </span>
          </div>

          <div className="cfg-summary-total" aria-live="polite">
            <strong>
              {formatCurrency(estimate.buildTotal)}
              {estimate.customQuoteFeatures.length > 0 ? (
                <span className="cfg-plus-mark" aria-label="plus custom quoted items">
                  +
                </span>
              ) : null}
            </strong>
            <span>One-time website build</span>
          </div>

          <div className="cfg-summary-rule" />

          <div className="cfg-summary-items">
            <div className="cfg-sum-row">
              <span>{estimate.sizeLabel}</span>
              <b>{formatCurrency(estimate.basePrice)}</b>
            </div>
            {estimate.extraPages > 0 ? (
              <div className="cfg-sum-row">
                <span>
                  {estimate.extraPages} extra{" "}
                  {estimate.extraPages === 1 ? "page" : "pages"}
                </span>
                <b>{formatCurrency(estimate.additionalPagesPrice)}</b>
              </div>
            ) : null}
            {estimate.features
              .filter(
                (feature) =>
                  isCustomQuoteFeature(feature) || (feature.price ?? 0) > 0,
              )
              .map((feature) => (
                <div key={feature.id} className="cfg-sum-row">
                  <span>{feature.name}</span>
                  <b className={isCustomQuoteFeature(feature) ? "is-custom" : ""}>
                    {isCustomQuoteFeature(feature)
                      ? "Custom quote"
                      : formatCurrency(feature.price ?? 0)}
                  </b>
                </div>
              ))}
          </div>

          <div className="cfg-summary-rule" />

          <div className="cfg-recurring-box">
            <span>Recurring monthly</span>
            <strong>
              {formatCurrency(estimate.monthlyRecurringTotal)}
              <small>/mo</small>
            </strong>
          </div>

          {estimate.dashboardLevel ? (
            <div className="cfg-sum-row">
              <span>
                {estimate.dashboardLevel === "advanced"
                  ? "Advanced admin dashboard"
                  : "Basic admin dashboard"}
              </span>
              <b>{formatCurrency(estimate.dashboardMonthly)}/mo</b>
            </div>
          ) : null}

          {estimate.recurringFeatures.map((feature) => (
            <div key={feature.id} className="cfg-sum-row">
              <span>{feature.name}</span>
              <b>{formatCurrency(feature.monthlyPrice ?? 0)}/mo</b>
            </div>
          ))}

          {estimate.carePlan ? (
            <div className="cfg-sum-row">
              <span>Optional website care plan</span>
              <b>{formatCurrency(estimate.carePlanMonthly)}/mo</b>
            </div>
          ) : null}

          <div className="cfg-sum-row">
            <span>Recurring quarterly</span>
            <b>{formatCurrency(estimate.quarterlyRecurringTotal)}/qtr</b>
          </div>

          <div className="cfg-summary-rule" />

          <div className="cfg-sum-row cfg-sum-row-strong">
            <span>
              Due upfront (
              {state.paymentSchedule === "full"
                ? estimate.monthlyRecurringTotal > 0
                  ? "build + 1st mo"
                  : "pay in full"
                : state.paymentSchedule === "monthly"
                  ? "1st month"
                  : "1st quarter"}
              )
            </span>
            <b>
              {formatCurrency(estimate.dueUpfront)}
              {estimate.customQuoteFeatures.length > 0 ? "+" : ""}
            </b>
          </div>

          <div className="cfg-sum-row">
            <span>12-month combined total</span>
            <b>
              {formatCurrency(estimate.selectedFirstYearTotal)}
              {estimate.customQuoteFeatures.length > 0 ? "+" : ""}
            </b>
          </div>

          {estimate.customQuoteFeatures.length > 0 ? (
            <div className="cfg-summary-warning">
              <strong>
                {estimate.customQuoteFeatures.length} custom-quoted{" "}
                {estimate.customQuoteFeatures.length === 1 ? "item" : "items"}
              </strong>{" "}
              excluded from the calculated total. Cody will confirm{" "}
              {estimate.customQuoteFeatures.length === 1 ? "it" : "them"} before
              quoting.
            </div>
          ) : null}

          <p className="cfg-summary-note">
            Estimate only — not a binding quote.{" "}
            {WEBSITE_CONFIGURATOR_CONFIG.hostingNotice}
          </p>

          <div className="cfg-summary-rule" />

          {confirmingReset ? (
            <div className="cfg-reset-confirm" role="alert">
              <p>Clear your current selections and start over?</p>
              <div>
                <button
                  type="button"
                  className="cfg-reset-yes"
                  onClick={handleResetConfirm}
                >
                  Yes, start over
                </button>
                <button
                  type="button"
                  className="cfg-reset-no"
                  onClick={() => setConfirmingReset(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="cfg-reset-link"
              onClick={() => setConfirmingReset(true)}
            >
              <RotateCcw aria-hidden="true" />
              Start over
            </button>
          )}
        </aside>
      </div>

      {/* Mobile sticky running estimate bar */}
      <div className="cfg-mobile-bar" role="region" aria-label="Running estimate">
        <div className="cfg-mobile-bar-numbers">
          <strong>
            {formatCurrency(estimate.buildTotal)}
            {estimate.customQuoteFeatures.length > 0 ? "+" : ""}
          </strong>
          <small>
            build · {formatCurrency(estimate.monthlyRecurringTotal)}/mo
          </small>
        </div>
        <button
          type="button"
          className="cfg-mobile-bar-btn"
          onClick={() =>
            summaryRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            })
          }
        >
          View estimate
        </button>
      </div>
    </div>
  );
}
