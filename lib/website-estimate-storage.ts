import {
  FEATURE_MAP,
  WEBSITE_CONFIGURATOR_CONFIG,
  type PaymentScheduleId,
  type WebsiteCategoryId,
  type WebsiteSizeId,
} from "@/config/website-configurator";
import {
  buildWebsiteEstimatePayload,
  clampExtraPages,
  generateEstimateReference,
  isValidCategoryId,
  isValidFeatureId,
  type EstimateSource,
  type OriginatingPage,
  type WebsiteEstimatePayload,
  type WebsiteEstimateSelectionInput,
  type WebsiteEstimateSubmissionInput,
} from "@/lib/website-estimator";

export interface StoredConfiguratorState {
  step: number;
  category: WebsiteCategoryId | null;
  size: WebsiteSizeId;
  extraPages: number;
  contactForm: boolean;
  selectedFeatureIds: string[];
  showMoreFeatures: boolean;
  carePlan: boolean;
  paymentSchedule: PaymentScheduleId;
  notes: string;
  reference: string;
  originatingPage: OriginatingPage;
  attachedToForms: boolean;
}

export interface StoredEstimateEnvelope {
  version: string;
  state: StoredConfiguratorState;
  payload: WebsiteEstimatePayload;
}

export const LEAD_FORM_DRAFT_KEYS = {
  contact: "YSS.leadFormDraft.contact.v1",
  demo: "YSS.leadFormDraft.demo.v1",
} as const;

export function createDefaultConfiguratorState(
  originatingPage: OriginatingPage = "/pricing",
): StoredConfiguratorState {
  return {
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
    reference: generateEstimateReference(),
    originatingPage,
    attachedToForms: false,
  };
}

export function selectionFromState(
  state: StoredConfiguratorState,
): WebsiteEstimateSelectionInput {
  return {
    category: state.category,
    size: state.size,
    extraPages: state.extraPages,
    contactForm: state.contactForm,
    selectedFeatureIds: state.selectedFeatureIds,
    carePlan: state.carePlan,
    paymentSchedule: state.paymentSchedule,
    notes: state.notes,
  };
}

export function toSubmissionEstimate(
  state: StoredConfiguratorState,
  source: EstimateSource,
): WebsiteEstimateSubmissionInput {
  return {
    estimate_reference: state.reference,
    estimate_version: WEBSITE_CONFIGURATOR_CONFIG.version,
    source,
    originating_page: state.originatingPage,
    category_id: state.category,
    website_size: state.size,
    additional_pages: clampExtraPages(state.extraPages),
    contact_form: state.contactForm,
    selected_feature_ids: state.selectedFeatureIds.filter(isValidFeatureId),
    optional_care_plan: state.carePlan,
    payment_schedule: state.paymentSchedule,
    additional_requirements: state.notes.trim(),
  };
}

function sanitizeStoredState(raw: unknown): StoredConfiguratorState | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;

  const category = isValidCategoryId(record.category) ? record.category : null;
  const size: WebsiteSizeId = record.size === "single" ? "single" : "business";
  const extraPages = clampExtraPages(record.extraPages);
  const rawSelected = Array.isArray(record.selectedFeatureIds)
    ? record.selectedFeatureIds
    : Array.isArray(record.selected)
      ? record.selected
      : [];
  const selectedFeatureIds = [
    ...new Set(rawSelected.filter((id): id is string => isValidFeatureId(id))),
  ];
  const requiresContact = selectedFeatureIds.some(
    (id) => Boolean(FEATURE_MAP[id]?.requiresContactForm),
  );
  const contactForm = requiresContact
    ? true
    : typeof record.contactForm === "boolean"
      ? record.contactForm
      : typeof record.contact === "boolean"
        ? record.contact
        : true;

  const showMoreFeatures = Boolean(record.showMoreFeatures ?? record.more);
  const carePlan = Boolean(record.carePlan ?? record.care);
  const rawPayment = record.paymentSchedule ?? record.payment;
  const paymentSchedule: PaymentScheduleId =
    rawPayment === "monthly" || rawPayment === "quarterly" ? rawPayment : "full";
  const notes = typeof record.notes === "string" ? record.notes.slice(0, 2000) : "";
  const reference =
    typeof record.reference === "string" && record.reference.trim().length > 0
      ? record.reference.trim()
      : generateEstimateReference();

  const rawOriginating = record.originatingPage;
  const originatingPage: OriginatingPage =
    rawOriginating === "/free-demo" ||
    rawOriginating === "/contact" ||
    rawOriginating === "/pricing"
      ? rawOriginating
      : "/pricing";

  const attachedToForms = Boolean(record.attachedToForms);

  const rawStep = Math.max(0, Math.min(4, Math.floor(Number(record.step) || 0)));
  const step = category ? rawStep : 0;

  return {
    step,
    category,
    size,
    extraPages,
    contactForm,
    selectedFeatureIds,
    showMoreFeatures,
    carePlan,
    paymentSchedule,
    notes,
    reference,
    originatingPage,
    attachedToForms,
  };
}

const estimateListeners = new Set<() => void>();
let cachedRawEstimate: string | null | undefined;
let cachedEnvelope: StoredEstimateEnvelope | null = null;

function notifyEstimateListeners(): void {
  cachedRawEstimate = undefined;
  for (const listener of estimateListeners) {
    listener();
  }
}

export function subscribeToEstimateStorage(listener: () => void): () => void {
  estimateListeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      estimateListeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === WEBSITE_CONFIGURATOR_CONFIG.storageKey) {
      cachedRawEstimate = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    estimateListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getStoredEstimateSnapshot(): StoredEstimateEnvelope | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WEBSITE_CONFIGURATOR_CONFIG.storageKey);
    if (raw === cachedRawEstimate) {
      return cachedEnvelope;
    }
    cachedRawEstimate = raw;
    if (!raw) {
      cachedEnvelope = null;
      return null;
    }
    const parsed = JSON.parse(raw) as { state?: unknown } | null;
    const state = sanitizeStoredState(parsed?.state);
    if (!state) {
      cachedEnvelope = null;
      return null;
    }
    const payload = buildWebsiteEstimatePayload(selectionFromState(state), {
      reference: state.reference,
      source: "configurator",
      originatingPage: state.originatingPage,
    });
    cachedEnvelope = {
      version: WEBSITE_CONFIGURATOR_CONFIG.version,
      state,
      payload,
    };
    return cachedEnvelope;
  } catch {
    cachedRawEstimate = null;
    cachedEnvelope = null;
    return null;
  }
}

export function getServerEstimateSnapshot(): StoredEstimateEnvelope | null {
  return null;
}

export function loadStoredEstimate(): StoredEstimateEnvelope | null {
  return getStoredEstimateSnapshot();
}

export function saveStoredEstimate(
  state: StoredConfiguratorState,
  source: EstimateSource = "configurator",
  mirrorToSession = false,
): WebsiteEstimatePayload {
  const payload = buildWebsiteEstimatePayload(selectionFromState(state), {
    reference: state.reference,
    source,
    originatingPage: state.originatingPage,
  });

  if (typeof window !== "undefined") {
    try {
      const envelope: StoredEstimateEnvelope = {
        version: WEBSITE_CONFIGURATOR_CONFIG.version,
        state,
        payload,
      };
      const serialized = JSON.stringify(envelope);
      window.localStorage.setItem(
        WEBSITE_CONFIGURATOR_CONFIG.storageKey,
        serialized,
      );
      if (mirrorToSession) {
        window.sessionStorage.setItem(
          WEBSITE_CONFIGURATOR_CONFIG.storageKey,
          JSON.stringify(payload),
        );
      }
      cachedRawEstimate = serialized;
      cachedEnvelope = envelope;
      for (const listener of estimateListeners) {
        listener();
      }
    } catch {
      // Ignore storage quota or private-browsing storage errors.
    }
  }

  return payload;
}

export function detachStoredEstimateFromForms(): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadStoredEstimate();
    if (existing) {
      const nextState: StoredConfiguratorState = {
        ...existing.state,
        attachedToForms: false,
      };
      saveStoredEstimate(nextState, "configurator", false);
    } else {
      notifyEstimateListeners();
    }
    window.sessionStorage.removeItem(WEBSITE_CONFIGURATOR_CONFIG.storageKey);
  } catch {
    // Ignore storage errors.
  }
}

export function clearStoredEstimate(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(WEBSITE_CONFIGURATOR_CONFIG.storageKey);
    window.sessionStorage.removeItem(WEBSITE_CONFIGURATOR_CONFIG.storageKey);
    notifyEstimateListeners();
  } catch {
    // Ignore storage errors.
  }
}

const EMPTY_DRAFT: Readonly<Record<string, string>> = Object.freeze({});
const draftListeners: Record<"contact" | "demo", Set<() => void>> = {
  contact: new Set(),
  demo: new Set(),
};
const draftCache: Record<"contact" | "demo", Record<string, string> | null> = {
  contact: null,
  demo: null,
};

function notifyDraftListeners(type: "contact" | "demo"): void {
  for (const listener of draftListeners[type]) {
    listener();
  }
}

export function subscribeToLeadFormDraft(
  type: "contact" | "demo",
  listener: () => void,
): () => void {
  draftListeners[type].add(listener);
  if (typeof window === "undefined") {
    return () => {
      draftListeners[type].delete(listener);
    };
  }
  const key = LEAD_FORM_DRAFT_KEYS[type];
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === key) {
      draftCache[type] = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    draftListeners[type].delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getLeadFormDraftSnapshot(
  type: "contact" | "demo",
): Readonly<Record<string, string>> {
  if (typeof window === "undefined") return EMPTY_DRAFT;
  if (draftCache[type] !== null) {
    return draftCache[type] as Readonly<Record<string, string>>;
  }
  const key = LEAD_FORM_DRAFT_KEYS[type];
  try {
    const raw =
      window.sessionStorage.getItem(key) ?? window.localStorage.getItem(key);
    if (!raw) {
      draftCache[type] = {};
      return draftCache[type] as Readonly<Record<string, string>>;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      draftCache[type] = {};
      return draftCache[type] as Readonly<Record<string, string>>;
    }
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "string") {
        clean[k] = v;
      }
    }
    draftCache[type] = clean;
    return clean;
  } catch {
    draftCache[type] = {};
    return draftCache[type] as Readonly<Record<string, string>>;
  }
}

export function getServerLeadFormDraftSnapshot(): Readonly<Record<string, string>> {
  return EMPTY_DRAFT;
}

export function loadLeadFormDraft(
  type: "contact" | "demo",
): Record<string, string> {
  return { ...getLeadFormDraftSnapshot(type) };
}

export function saveLeadFormDraft(
  type: "contact" | "demo",
  values: Record<string, string>,
): void {
  draftCache[type] = { ...values };
  if (typeof window !== "undefined") {
    const key = LEAD_FORM_DRAFT_KEYS[type];
    try {
      const serialized = JSON.stringify(draftCache[type]);
      window.sessionStorage.setItem(key, serialized);
      window.localStorage.setItem(key, serialized);
    } catch {
      // Ignore storage errors.
    }
  }
  notifyDraftListeners(type);
}

export function updateLeadFormDraftField(
  type: "contact" | "demo",
  fieldName: string,
  value: string,
): void {
  const current = getLeadFormDraftSnapshot(type);
  saveLeadFormDraft(type, { ...current, [fieldName]: value });
}

export function clearLeadFormDraft(type: "contact" | "demo"): void {
  draftCache[type] = {};
  if (typeof window !== "undefined") {
    const key = LEAD_FORM_DRAFT_KEYS[type];
    try {
      window.sessionStorage.removeItem(key);
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors.
    }
  }
  notifyDraftListeners(type);
}
