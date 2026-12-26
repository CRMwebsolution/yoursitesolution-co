# Website change log

## 2026-11-26 — Codex

- Added `/admin` as a shortcut to the private Your Site Solution lead dashboard.

## 2026-11-27 10:29 PM EST — Antigravity

### What it did

- Added stateless OSINT prospect preview route at `/for/[slug]` (`app/for/[slug]/page.tsx`, `app/for/[slug]/for-preview.css`, `components/osint-prospect-preview.tsx`, `lib/osint-preview.ts`) that decodes Base64URL `?t=` tokens in memory with zero cloud database dependency.
- Built two interactive prospect modes styled in Your Site Solution's brand theme using real `config/site.ts` pricing and policies:
  - Contractor / permit mode with a 60-second homeowner estimate widget (instant owner + customer email notifications, optional higher-fee SMS upgrade note) and a 3M Trailer Rental (`https://3mtr.com`) driveway-safe dump/utility/car trailer card with same-day pickup depending on availability.
  - Admin / dispatcher role mode with an interactive `$16`–`$35/hr` loaded payroll comparison against flat project-quoted 24/7 Your Site Solution automations.
- Added `noindex, nofollow` metadata on `/for/[slug]` and added `/for/` to `disallow` in `app/robots.ts`.

### Database changes

- None.

### Other relevant changes

- Updated n8n workflow `RYD9gLfzQtzQKQDv` (`YSS + 3MTR - Morning Gmail Digest & Local Sync API`, active version `806978f0-6aab-48b4-9be7-d4688630415f`) so morning digest cards include direct `https://yoursitesolution.com/for/[slug]?t=...` interactive preview links alongside `/admin`.
- Configured local `enc-osint-sniper` (`NEXT_PUBLIC_PREVIEW_BASE_URL="https://yoursitesolution.com"`) to generate public `yoursitesolution.com/for/[slug]?t=...` links in outreach drafts.
- Verification run on `yoursitesolution-co`: `tsc --noEmit` passed, targeted `eslint` on all new/modified files passed with 0 errors/warnings (note: pre-existing lint issues remain in untouched `components/language-provider.tsx` and `scripts/test-reply-preview.cjs`), and `npm run build` (Next.js 16.2.6) succeeded.

## 2026-11-27 10:55 PM EST — Antigravity

### What it did

- Disconnected the private OSINT lead dashboard from `yoursitesolution.com` by removing the `/admin -> https://yss-ops.vercel.app/` redirect from `next.config.ts`, freeing `/admin` for the public customer-facing admin dashboard showcase.

### Database changes

- None.

### Other relevant changes

- Updated n8n workflow `RYD9gLfzQtzQKQDv` (active version `5ff7f0d4-8068-4dc8-9df9-1d015a387c3a`) so morning digest links no longer point to `https://yoursitesolution.com/admin` and Gmail draft HTML keeps `Live preview:` explicitly labeled.
- Verification run: `tsc --noEmit`, `eslint next.config.ts`, and `npm run build` (Next.js 16.2.6) passed.


## 2026-11-27 — Codex

- Switched prospect previews to 30-day encrypted, display-only links and removed analytics from personalized preview pages. Older links open a generic page with examples and a contact option.
- Corrected canonical URLs on marketing pages and kept route URLs unchanged while scoping analytics to the marketing layout.
- Hardened the contact, demo, and tool follow-up submission endpoint with field limits and a bounded webhook request.
- Published a 3 M Trailer Rental case study and clarified the estimate demo’s sample confirmation.


## 2026-11-27 — Codex

- Rebuilt the public prospect previews as standalone concepts with a business-name header and trade-specific services, typography, color, and illustrative project imagery.
- Added service cards that prefill the estimate demo, plus a separate interactive workflow walkthrough for hiring leads. Existing prospect links and token handling are compatible with the new layouts.
- Kept the marketing navigation and analytics on marketing pages. Personalized concepts retain their preview, contact, and public pricing links.
- Matched clearly named trades when a lead has a generic trade category, and used a generic business label for unnamed leads.
- Applied the trade-name fallback to broad remodel and addition permit classifications.


## 2026-12-24 8:33 AM EST — Antigravity

### What it did

- Replaced the static `/pricing` page with a five-step interactive Website Configurator rebuilt natively in Next.js App Router, TypeScript, and Your Site Solution's brand design system (`--pine`, `--copper`, `--parchment`, `--salt`, Source Serif 4 / Source Sans 3):
  - Created centralized, typed pricing configuration in `config/website-configurator.ts` containing all 8 categories, 46 features (removing standalone service/estimate request form add-ons per owner clarification and adding `contactPhotoUploads` — "Photo uploads on contact forms" at `$50` one-time / `$0/month`), base sizes (`$300` single-page, `$750` 3–5 page business), additional pages (`$100` each), recurring services (Basic dashboard `$25/mo`, Advanced dashboard `$35/mo`, Optional website care plan `$25/mo`, Analytics and campaign tracking `$10/mo`), recursive dependencies, custom-quote flags, payment-plan multiplier (`1.2`), visibility, and sort order. Types are structured so a future automation quote calculator can share the same configuration pattern.
  - Created isomorphic pricing, dependency resolution, plain-text summary, and server-side validation engine in `lib/website-estimator.ts`. Shared prerequisites are auto-added once without double-charging; highest required dashboard tier wins (never stacking basic + advanced); custom-quoted items (`price: null`) are explicitly excluded from numeric totals; payment plans calculate Pay in full (`100%`), Monthly (`build / 10` × 12 months + monthly ongoing), and Quarterly (`build * 0.30` × 4 quarters + quarterly ongoing).
  - Created SSR-safe `useSyncExternalStore` client persistence in `lib/website-estimate-storage.ts` storing configurator progress/estimates under `YSS.websiteEstimate.v2` (`localStorage`, mirrored to `sessionStorage` on handoff) and preserving `/free-demo` and `/contact` form drafts across round-trips.
  - Built `components/website-configurator.tsx`, `app/(marketing)/pricing/pricing-configurator.css`, and updated `app/(marketing)/pricing/page.tsx` with running estimated price sidebar, sticky mobile estimate bar, category-recommended features + expandable `"Don't see what you like? Click here for more features"` (deduplicated), one-sentence scenarios on every feature, exact hosting wording, non-binding estimate notice, unique `YSS-...` reference, Copy estimate, Print estimate (`@media print`), Edit selections, and inline Start over confirmation.
  - Integrated `/free-demo` (`app/(marketing)/free-demo/page.tsx`) and `/contact` (`app/(marketing)/contact/page.tsx`) with `"Already know what you want? See the estimated price here."` linking to `/pricing?return=demo` and `/pricing?return=contact`, and upgraded `components/lead-form.tsx` + `components/lead-estimate.css` to preserve entered form fields across navigation and render a compact configured website summary card with Edit and Remove actions while keeping both forms fully usable without the configurator.
  - Updated `app/api/lead/route.ts` to validate incoming `website_estimate` selections on `"contact"` and `"demo"` submissions, authoritatively recalculate all prices/dependencies/recurring fees/totals on the server from `config/website-configurator.ts` (ignoring client-supplied dollar values), and append the verified `website_estimate` object onto the existing `N8N_LEAD_WEBHOOK` payload without removing or changing any existing fields.
  - Added automated verification suite `scripts/test-website-configurator.mjs`.

### Database changes

- None.

### Other relevant changes

- **Modified files**:
  - `app/(marketing)/pricing/page.tsx`
  - `app/(marketing)/free-demo/page.tsx`
  - `app/(marketing)/contact/page.tsx`
  - `components/lead-form.tsx`
  - `app/api/lead/route.ts`
- **New files**:
  - `config/website-configurator.ts`
  - `lib/website-estimator.ts`
  - `lib/website-estimate-storage.ts`
  - `components/website-configurator.tsx`
  - `app/(marketing)/pricing/pricing-configurator.css`
  - `components/lead-estimate.css`
  - `scripts/test-website-configurator.mjs`
- **Webhook contract**: Existing `/api/lead` payload fields (`form_type`, `source`, `name`, `business_name`, `email`, `phone`, `preferred_contact`, `current_website`, `budget`, `timeline`, `details`, `business_summary`, `target_customer`, `primary_action`, `features`, `style_assets`, `submitted_at`, `page_url`, `user_agent`) are preserved unchanged. When a customer submits with an attached estimate, `website_estimate` is appended with server-recalculated fields (`estimate_reference`, `estimate_version`, `source`, `originating_page`, `category_id`, `category`, `website_size`, `website_size_label`, `additional_pages`, `contact_form`, `selected_feature_ids`, `resolved_feature_ids`, `auto_added_prerequisite_ids`, `auto_added_prerequisites`, `selected_features`, `dashboard_level`, `dashboard_monthly`, `optional_care_plan`, `care_plan_monthly`, `analytics_tracking`, `analytics_monthly`, `build_estimate`, `ongoing_monthly`, `ongoing_quarterly`, `payment_schedule`, `monthly_build_payment`, `monthly_combined_payment`, `quarterly_build_payment`, `quarterly_combined_payment`, `scheduled_build_total`, `first_year_estimate`, `custom_quote_needed`, `unpriced_items`, `unpriced_feature_ids`, `additional_requirements`, `estimate_only`, `standard_hosting_included`, `hosting_notice`, `created_at`). Request body cap bumped from 32 KB to 48 KB (`49_152` bytes). No credentials are exposed to frontend code, and the webhook fires only on form submission.
- **Configuration instructions**: To add, remove, hide (`visible: false`), reorder (`sortOrder`), change category recommendations (`categories[].recommendedFeatureIds`), adjust prices (`price`, `monthlyPrice`, `baseSizes`, `additionalPage`, `dashboardTiers`, `carePlan`), or change payment-plan markup (`paymentPlan.markupMultiplier`), edit only `config/website-configurator.ts` — both the UI and server-side `/api/lead` recalculation read directly from it.
- **Verification results**:
  - `node scripts/test-website-configurator.mjs`: passed all 19 pricing, dependency, category-deduplication, custom-quote exclusion, and mocked `/api/lead` webhook contract checks (including `$300`/`$30/mo`, `$750`/`$75/mo`, `$1,100`/`$35/mo`, `$1,500`/`$35/mo`, `$2,500`/`$35/mo`, analytics + advanced dashboard `$45/mo`, `$50` photo uploads on contact forms, and tampered client-price rejection/recalculation).
  - `node scripts/test-reply-preview.cjs`: passed all 145 existing checks (no regressions).
  - Targeted `eslint` across all 10 new/modified TS/TSX/MJS files: 0 errors, 0 warnings (pre-existing untouched lint issues remain in `components/language-provider.tsx`, `components/osint-prospect-preview.tsx`, and `scripts/test-reply-preview.cjs`).
  - `npm run build` (Next.js 16.2.6) and `npx tsc --noEmit`: both passed with exit code 0.
  - End-to-end live browser QA against production server (`next start`) wired to a local mock webhook receiver (`127.0.0.1:3106`, zero live emails/webhooks sent): verified all 5 configurator steps, all QC calculations, Copy/Start over, full `/free-demo` <-> `/pricing?return=demo` round-trip with preserved fields + verified `website_estimate` payload capture, full `/contact` <-> `/pricing?return=contact` round-trip with preserved fields + Remove estimate + clean non-estimate payload capture, and 375px mobile responsiveness with zero document horizontal overflow.
- **Deployment / Git status**: Pushed to branch `feat/website-pricing-configurator` (not pushed or merged to `main`).


## 2026-12-24 10:45 AM EST — Antigravity

### What it did

- Aligned the Website Configurator configuration, estimator engine, client storage, UI, and test suite to the authoritative `YSS_Website_Configurator_v2_2.html` reference (`estimate_version: "2.2"`):
  - Updated `config/website-configurator.ts` to match all 8 categories and all 44 features from v2.2 with 0 structural diffs:
    - Removed superseded features (`reviews`, `subscribers`, `emailMarketing`, `emailReplies`, and older `contactPhotoUploads` ID).
    - Renamed contact-form photo uploads to `photoUpload` (`$50` one-time, `requiresContactForm: true`).
    - Replaced free reviews with paid review options only: `googleReviews` (`$100`, third-party subscription separate) and `independentReviews` (`$150` + `admin` basic dashboard).
    - Updated `members` to `"Free-to-join member accounts"`, `marketing` (`$200`, `deps: ["admin"]`, `dashboard: "advanced"`), `analytics` (`"Website analytics & campaign tracking"`, `$0` build, `$10/month` including campaign link creation and tracking), `tickets` (`"Online ticket sales"`), and updated category recommendations plus essential recommended IDs `["admin", "analytics"]`.
  - Updated `lib/website-estimator.ts` and `lib/website-estimate-storage.ts` to enforce `photoUpload` ↔ `contactForm` coupling both client-side and server-side, expose `feature_monthly` and per-feature `ongoing_monthly` in the `website_estimate` webhook payload, and format `"Included with dashboard"` / `"(review)"` labels in copied plain-text estimates.
  - Updated `components/website-configurator.tsx` so selecting `photoUpload` automatically enables the free contact form, unchecking the contact form automatically removes `photoUpload`, dashboard-bundled `$0` features (`articles`, `offers`) display `"With dashboard"`, custom-range features display `"$300–$750 (review)"`, auto-added prerequisites explicitly state that any listed charge is included in the total, and the running estimate sidebar dynamically lists all selected recurring-fee features.
  - Updated `scripts/test-website-configurator.mjs` with all 11 authoritative v2.2 test cases plus v2.2 catalog, coupling, and mocked `/api/lead` webhook assertions (24 checks total; test cases remain strictly test-only and are never exposed as public presets).

### Database changes

- None.

### Other relevant changes

- **Modified files**:
  - `config/website-configurator.ts`
  - `lib/website-estimator.ts`
  - `lib/website-estimate-storage.ts`
  - `components/website-configurator.tsx`
  - `scripts/test-website-configurator.mjs`
- **Webhook contract additions (v2.2)**: `website_estimate.estimate_version` is now `"2.2"`, top-level `feature_monthly` reports the sum of feature-level monthly add-ons (e.g. `10` for `analytics`), and each `selected_features[]` / `auto_added_prerequisites[]` item uses `ongoing_monthly`. Server-side validation rejects superseded feature IDs (`reviews`, `subscribers`, `emailReplies`, `serviceRequest`, etc.) with HTTP `400` and enforces `contact_form: true` whenever `photoUpload` is selected.
- **Verification results**:
  - Verified 0 structural diffs between `YSS_Website_Configurator_v2_2.html` `CONFIG` and `config/website-configurator.ts` across version, all 8 categories, and all 44 features.
  - `node scripts/test-website-configurator.mjs`: passed all 24 v2.2 checks (including all 11 authoritative `testCases`, payment schedules, `photoUpload` contact-form coupling, and mocked `/api/lead` payloads).
  - `node scripts/test-reply-preview.cjs`: passed all 145 existing checks.
  - Targeted `eslint` on all touched files: 0 errors, 0 warnings.
  - `npm run build` (Next.js 16.2.6) and `npx tsc --noEmit`: both exited `0`.
  - Live browser QA against local production server (`next start`) wired to a temporary local mock webhook (`127.0.0.1:3108`, zero live communications): verified all v2.2 catalog items, 44 unique features (0 duplicates), absence of removed features, `photoUpload` ↔ contact-form coupling, `googleReviews` (`$850` / `$0/mo`), `independentReviews` (`$1,050` / `$25/mo`), `independentReviews` + `analytics` (`$1,050` / `$35/mo` / `$105/qtr`), `/contact` ↔ `/pricing?return=contact` round-trip with server-verified v2.2 payload capture, and 375px mobile step-bar fit with zero horizontal overflow.
- **Deployment / Git status**: Pushed to branch `feat/website-pricing-configurator` (not pushed or merged to `main`).


## 2026-12-24 11:40 AM EST — Antigravity

### What it did

- Separated **Due Upfront** (build or 1st build installment + 1st ongoing installment) from the **12-month combined total (not due all at once)** across the website configurator, `/contact` and `/free-demo` summary cards, `/api/lead` payload, and copied text estimates:
  - Updated `lib/website-estimator.ts` to compute and return authoritative `dueUpfrontBuild`, `dueUpfrontOngoing`, `dueUpfrontOngoingPeriod` (`"month" | "quarter"`), and `dueUpfront` (`roundCurrency(dueUpfrontBuild + dueUpfrontOngoing)`), plus server-recalculated `due_upfront_build`, `due_upfront_ongoing`, `due_upfront_ongoing_period`, and `due_upfront` fields on `WebsiteEstimatePayload`:
    - `full` (Pay in full): `buildTotal + monthlyRecurringTotal` (100% build + 1st month ongoing).
    - `monthly`: `monthlyBuildPayment + monthlyRecurringTotal` (1st monthly build installment + 1st month ongoing).
    - `quarterly`: `quarterlyBuildPayment + quarterlyRecurringTotal` (1st quarterly build installment + 1st quarter ongoing).
    - Updated `formatEstimatePlainText` to present `Estimated due upfront` with its exact breakdown and explicitly note `First-year combined estimate (all 12 months, not due all at once)`.
  - Updated `components/website-configurator.tsx` and `app/(marketing)/pricing/pricing-configurator.css` so Step 5 payment option cards, the Step 5 totals breakdown (`Estimated due upfront` highlighted primary card), and the running sidebar display the exact due-upfront breakdown (e.g. `$1,100` build + `$25/mo` -> `$1,125` Pay in full, `$135` Monthly, `$405` Quarterly) while explicitly labeling the 12-month combined total as not due all at once.
  - Updated `components/lead-form.tsx` and `components/lead-estimate.css` so the compact configured-website card on `/contact` and `/free-demo` highlights **Due upfront**, **One-time build**, and **Ongoing services**, clarifies the 12-month combined total in the meta line, and adds `#lead-form { scroll-margin-top: 120px; }` so anchor jumps clear the sticky header.
  - Updated `scripts/test-website-configurator.mjs` with automated assertions for `dueUpfront*` and server-recomputed `due_upfront*` fields across `full`, `monthly`, and `quarterly` schedules.

### Database changes

- None.

### Other relevant changes

- **Modified files**:
  - `lib/website-estimator.ts`
  - `components/website-configurator.tsx`
  - `app/(marketing)/pricing/pricing-configurator.css`
  - `components/lead-form.tsx`
  - `components/lead-estimate.css`
  - `scripts/test-website-configurator.mjs`
- **Webhook contract additions**: Appends server-recalculated `due_upfront_build`, `due_upfront_ongoing`, `due_upfront_ongoing_period` (`"month" | "quarter"`), and `due_upfront` to `website_estimate` on `/api/lead` submissions; all existing fields remain preserved.
- **n8n workflow updates (`ewZDI3diwjEVr2aR`)**:
  - Updated and published **Your Site Solution - Contact Research and Replies** (`https://n8n.southernautomate.com/workflow/ewZDI3diwjEVr2aR`, active version `6b44faed-0134-49e7-8f01-3b6026c3b54c`) to parse v2.2 `website_estimate` and `due_upfront*` (with exact computed fallback if omitted), instruct AI assessment/reply prompts that upfront due is never a full year of ongoing fees at once, upgrade both `Send Owner Brief` and `Send Customer Reply` to branded scannable HTML emails (with plain-text fallbacks) whose leading KPI box highlights **Due Upfront** + breakdown followed by **Build Price** and **Ongoing**, and keep full execution logging enabled (`saveDataSuccessExecution: "all"`, `saveDataErrorExecution: "all"`, `saveManualExecutions: true`, `errorWorkflow: "vxwhtCC2LjTcKmwx"`).
- **Verification results**:
  - `node scripts/test-website-configurator.mjs`: passed all 24 checks (including `full` `$1,125`, `monthly` `$135`, and `quarterly` `$405` upfront-due assertions).
  - `node scripts/test-reply-preview.cjs`: passed all 145 existing checks.
  - Local n8n upfront-due script verification: passed (`$1,125` full, `$135` monthly, `$405` quarterly in both HTML and plain-text email outputs).
  - Targeted `eslint` on modified TS/TSX/MJS files: 0 errors, 0 warnings.
  - `npm run build` (Next.js 16.2.6 production build + TypeScript): exited `0`.
  - Live browser verification on `/pricing` and `/contact#lead-form`: confirmed `$1,125` (Pay in full), `$135` (Monthly), and `$405` (Quarterly) upfront figures across Step 5, sidebar, and compact `/contact` summary card.
  - Live n8n `get_workflow_details` check: confirmed version `6b44faed-0134-49e7-8f01-3b6026c3b54c` is active and published.
- **Deployment / Git status**: Pushed to branch `feat/website-pricing-configurator` (not pushed or merged to `main`).


## 2026-12-24 11:56 AM EST — Antigravity

### What it did

- Merged completed branch `feat/website-pricing-configurator` (`28099d2`, `7b0434b`, `3bfa13b`) into `main` using a standard merge commit (`Merge branch 'feat/website-pricing-configurator' into main`), bringing the full v2.2 interactive `/pricing` Website Configurator, `/free-demo` & `/contact` round-trip integration, server-recalculated `/api/lead` `website_estimate` payload (including `due_upfront*` fields), and upfront-due UI clarifications onto `main`.

### Database changes

- None.

### Other relevant changes

- **Verification on `main` prior to push**:
  - `node scripts/test-website-configurator.mjs`: passed all 24 v2.2 checks.
  - `node scripts/test-reply-preview.cjs`: passed all 145 existing checks.
  - `npm run build` (Next.js 16.2.6 + TypeScript): exited `0` (36/36 static pages generated).
- **Related live automation**: n8n workflow `ewZDI3diwjEVr2aR` (**Your Site Solution - Contact Research and Replies**, active version `6b44faed-0134-49e7-8f01-3b6026c3b54c`) is already published live and matches the v2.2 + `due_upfront*` payload contract.
- **Deployment / Git status**: Pushed `main` to `origin/main` per explicit request (`push to main`). If Vercel automatic production deployment is connected to `main`, it will trigger automatically from this push; no separate manual production deploy was run.


## 2026-12-26 9:42 AM EST — Codex

### What it did

- Pinned Next.js and eslint-config-next to 16.5.3 and regenerated the npm lockfile to apply the December Next.js security fixes. React and React DOM remain at 19.2.6.

### Database changes

- None.

### Other relevant changes

- Verified a clean npm install, production build and TypeScript check, 169 existing test checks, and 12 local HTTP smoke checks. The smoke checks did not call live webhooks.
- Full lint reports the same 8 errors and 2 warnings under both the old and new ESLint presets.
- This is a feature-branch push for Vercel preview verification. No merge or production promotion is part of this push.

## 2026-12-26 9:46 AM EST — Codex

### What it did

- Merged the verified Next.js 16.5.3 security patch from fix/nextjs-security-16-5-3 (cd9cac1) into main for Your Site Solution.

### Database changes

- None.

### Other relevant changes

- The exact source commit passed a clean npm install, production build and TypeScript check, 169 existing checks, and 12 local HTTP smoke checks. Lint reports the same existing 8 errors and 2 warnings with both presets.
- The Vercel preview for cd9cac1 was ready on Next.js 16.5.3 and returned HTTP 200 for the homepage, pricing, and contact pages.
- This main push triggers the configured Vercel production deployment. The production build and domain assignment will be verified after the push.
