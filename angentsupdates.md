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
