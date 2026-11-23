# ResumeNest — Phases 1–6

> **Full documentation is in [`docs/`](docs/README.md)**: setup, environment variables, database, deployment, payments, admin guide, maintenance, testing, launch checklist and the production readiness report.


Premium AI resume builder website: foundation + homepage + page structure.
Built with **Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Framer Motion · Lucide Icons**.

> The brand name is set in one place: `src/config/brand.ts`.

## Run it

Requires Node.js 18.18 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run start      # serve the production build
npm run typecheck  # TypeScript check
```

**Accounts need Supabase:** follow `SETUP-PHASE-3.md` (database migrations, `.env.local`, email + Google settings).
Without it, public pages and the editor still work; sign-in pages explain that setup is needed.

**Testing on your phone:** run `npm run dev -- -H 0.0.0.0` on your computer, then open
`http://<your-computer-IP>:3000` on a phone connected to the same Wi-Fi. Or deploy to Vercel/Netlify
(connect the repo, no settings needed) and open the preview link.

## Pages

| Route | What it is |
|---|---|
| `/` | Full homepage (sections A–L) |
| `/editor/[id]` | **Account CV editor** (sign-in required): autosaves to the database, save status, undo/redo, conflict handling between tabs/devices, photo upload to storage |
| `/builder` | **Quick editor** (no account needed, saves in this browser): 36 templates, text size, premium PDF gate, photo upload, custom skills, click-to-edit text on the resume, colors, fonts, photo shapes, autosave in the browser, Download PDF (A4) |
| `/templates` | **Template library**: 36 templates in 10 categories, search, category/access/style/layout/photo/color filters, sort (recommended/newest/popular), Free/Premium labels, select flow |
| `/templates/[slug]` | Template preview page: large A4 demo preview, colors, fonts, text size, photo options, Select Template, similar templates |
| `/features` | AI tools, live customization editor, ATS section, how it works |
| `/pricing` | Pricing cards (monthly/yearly toggle), FAQ |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Supabase authentication (email + password, verification, reset, optional Google) |
| `/onboarding` | 5-step setup after sign-up (saved to the database, every question skippable) |
| `/design-system` | Live style guide: colors, gradients, typography, buttons, cards, icons, forms, shadows, spacing, light/dark theme preview |
| `/dashboard` (+ `/resumes`, `/templates`, `/settings`, `/profile`, `/help`, `/ai-generator`, `/cover-letters`, `/ats-analyzer`) | Protected dashboard: stats, quick actions, resumes, activity, subscription, account settings |
| `/about`, `/contact`, `/privacy`, `/terms` | Footer pages (privacy & terms are placeholders) |
| 404, error, loading | Branded not-found, error (with retry) and loading screens |

## Where to change things

| Change | File |
|---|---|
| Brand name, tagline, logo image, support email, social links | `src/config/brand.ts` |
| Colors, fonts, shadows, animations, typography scale, light/dark tokens | `src/app/globals.css` (see `/design-system`) |
| UI kit | `src/components/ui/` — Button, Card, IconBadge, Input/Field/Select/Switch/Checkbox, Badge, Spinner/Skeleton |
| Navigation & footer links | `src/config/site.ts` |
| Templates (names, categories, free/premium, colors, features) | `src/config/templates/catalog.ts` → then run `npm run templates:seed` and apply the new seed migration |
| AI feature cards | `src/config/features.ts` |
| Plans & placeholder prices | `src/config/pricing.ts` |
| FAQ | `src/config/faq.ts` |
| Sample testimonials (clearly labeled demo content) | `src/config/testimonials.ts` |
| Fictional resume data used in previews | `src/config/sample-resume.ts` |
| Font pairings for resumes | `src/config/fonts.ts` (fonts loaded in `src/app/layout.tsx`) |
| Resume designs (36 layouts) | `src/components/resume/layouts/core.tsx`, `extra.tsx`, `specialist.tsx` (registry in `layouts/index.ts`) |

## Folder structure

```
src/
├─ app/
│  ├─ (marketing)/        # pages with navbar + footer
│  │  ├─ page.tsx         # homepage
│  │  ├─ templates/ features/ pricing/ about/ contact/ privacy/ terms/
│  ├─ (auth)/login, (auth)/register
│  ├─ dashboard/          # own layout (sidebar)
│  ├─ layout.tsx          # fonts, metadata
│  ├─ globals.css         # Tailwind + brand theme
│  ├─ error.tsx  loading.tsx  not-found.tsx  robots.ts  sitemap.ts  icon.svg
├─ components/
│  ├─ ui/        Button, Badge, Container, SectionHeading, Reveal, Logo, EmptyState, GradientBlobs, SocialIcon
│  ├─ layout/    Navbar, Footer, MarketingShell, PageHeader, InfoPage, DashboardShell
│  ├─ resume/    ResumePreview (8 layouts), TemplateCard, TemplateGallery, TemplatePreviewModal
│  ├─ sections/  Hero, TemplateShowcase, AiFeatures, HowItWorks, CustomizationShowcase,
│  │             AtsSection, PricingCards, PricingPreview, Testimonials, Faq, FinalCta
│  └─ auth/      AuthShell, AuthForm
├─ config/       brand, site, templates, features, pricing, faq, testimonials, sample-resume
├─ lib/
│  ├─ utils.ts  env.ts
│  ├─ supabase/config.ts   # Phase 2 prep (no package installed yet)
│  ├─ auth/types.ts        # AuthService interface
│  ├─ ai/types.ts, provider.ts   # AIProvider interface (throws "not configured")
│  └─ payments/types.ts    # PaymentProvider interface
└─ types/        resume.ts, plans.ts
```

## Notes

- The editor saves to the browser's local storage for now; Phase 2 moves this to the Supabase database.
- Resume previews are pure HTML/CSS (sized with container-query units), so they stay sharp at any size with no images.
- Animations respect the device's "reduce motion" setting.
- No fake AI, auth or payments: those buttons lead to pages that say clearly what is not connected yet.

## Phase 3 structure

```
supabase/migrations/        SQL: tables, triggers, RLS, avatar storage
supabase/tests/             local RLS test suite (npm run test:db)
src/middleware.ts           session refresh + route protection
src/lib/supabase/           browser, server, admin (service role) and middleware clients
src/lib/data/dashboard.ts   server-side data loading (always re-checks the user)
src/app/(auth)/actions.ts   register, login, logout, forgot/reset, resend, Google
src/app/auth/confirm/       email-link + OAuth landing route
src/app/dashboard/actions.ts profile, avatar, email, password, preferences, templates, delete
src/app/api/account/export/ JSON data export
```

## Phase 4 — template library

- **Catalog:** `src/config/templates/catalog.ts` is the single source of template metadata (36 active: 14 Free, 22 Premium).
  The database table `public.templates` mirrors it via `supabase/migrations/20261122000004_template_catalog_seed.sql`
  (regenerate with `npm run templates:seed`).
- **Adding a template (scales to 50–100):** add a layout component, register it in `src/components/resume/layouts/index.ts`,
  add one catalog entry, run `npm run templates:seed`, apply the migration. Gallery, filters, preview page and dashboard pick it up automatically.
- **Selection:** `selectTemplateAction` (`src/app/templates/actions.ts`) saves the template + style to `public.user_template_selections`
  (one per user). Premium is checked on the server and again by the database trigger `enforce_template_access`.
- **Visitors:** choosing a template asks them to sign up/log in; the template is kept through sign-up (`pending_template`)
  and onboarding returns them to `/templates/<slug>?intent=select`.
- **Premium:** no payments yet. Premium templates can be previewed and edited; selecting them or downloading the PDF
  shows an honest "launching soon — nothing has been charged" prompt. A paid plan in `subscriptions` (active/trialing) unlocks them.

## Phase 5 — CVs saved to the account

- **Table:** `public.resumes` (migration `20261122000005_resumes.sql`) — one row per CV; RLS so users only touch their own;
  `version` increases on every change so edits from two tabs/devices never silently overwrite each other.
- **Plan limit:** Free = 1 CV, paid plans unlimited (see "Plans" below).
- **Photos:** bucket `resume-photos`, path `<user>/<cv>/<file>`, 2 MB, JPG/PNG/WebP, owner-only writes.
- **Server actions:** `src/app/dashboard/resumes/actions.ts` (create, save, load, rename, duplicate, delete, photo upload, import a browser CV).
  Everything the browser sends is cleaned in `src/lib/resume/validate.ts`.
- **Editor:** `src/components/builder/ResumeBuilder.tsx` with `useHistory` (undo/redo) and `useCloudSave` (autosave, retry, offline, conflicts).
- **Pages:** `/dashboard/resumes` (My CVs), `/editor/[id]` (editor), dashboard home shows recent CVs and the real CV count.
- Account data export now includes CVs; deleting an account also removes CV photos.

## Phase 6 — AI tools

- **Provider:** set `AI_PROVIDER` (anthropic / openai / gemini), `AI_API_KEY` and optionally `AI_MODEL` in `.env.local`.
  The key is read only on the server (`src/lib/ai/config.ts`); requests go straight from the server to the provider (`src/lib/ai/client.ts`, no SDK needed).
  Without a key every AI button says "AI isn't switched on yet" — no fake answers.
- **Access by plan (no credits):** Premium = AI in the editor; Pro = also AI Resume Generator, AI cover letters, AI recruiter review.
  Checked on the server and again in the database (`start_ai_request`), with a hidden fair-use limit per day (Premium 60, Pro 200)
  so one account can't run up the AI bill. Failed requests are released and don't count.
- **In the editor:** summary writer (3 options), "Improve with AI" (improve / shorter / fix grammar) on the summary and each achievement,
  achievement writer per job (with optional notes), skill suggestions. Suggestions are previews until "Use this"; Undo works.
- **Dashboard tools:** AI Resume Generator (`/dashboard/ai-generator`, turns your own notes into a new CV), Cover Letters (`/dashboard/cover-letters`, generate, edit, save, copy, .txt),
  ATS Analyzer (`/dashboard/ats-analyzer`, free rule-based score + job keyword match in `src/lib/ats/analyze.ts`, plus optional AI recruiter review).
- **Safety:** prompts tell the model to use only the user's facts and to write [placeholders] instead of inventing numbers; CV/job text is passed as data;
  answers are validated against a strict shape; 12 AI requests per minute per user.

## Plans (earning model, no credits)

| | Free – $0 | Premium – $7/month | Pro – $15/month |
|---|---|---|---|
| Templates | 14 free | All 36 | All 36 |
| CVs | 1 | Unlimited | Unlimited |
| PDF downloads | 3 a month | Unlimited | Unlimited |
| Customization | Template's own colors and font | Every color, font, text size | Same as Premium |
| AI | — | Summary, achievements, skills, improve text | + AI Resume Generator, AI cover letters, AI recruiter review |
| ATS score + keyword check | ✓ | ✓ | ✓ |

- Change prices, limits and which plan each AI tool needs in **`src/config/pricing.ts`**.
  Limits are also enforced in the database — keep `supabase/migrations/20261122000007_plans_without_credits.sql` in sync
  (`resume_limit`, `pdf_download_limit`, `ai_feature_plan`, `ai_daily_limit`).
- Downloads: the editor asks the server (`record_pdf_download`) before printing; the print copy only exists after that check.
  Because PDFs are made by the browser's print dialog, a determined user could still screenshot or copy the page —
  a server-generated PDF would make this stricter.
- No payment is taken yet. A user's plan is the `subscriptions` row (set by the payment integration in the next phase).

## Phase 11 — Super Admin dashboard (`/admin`)

- Separate login at `/admin/login`. Three roles: **Support** (view only), **Admin** (users, subscriptions, templates), **Super Admin** (also roles, plans & pricing, platform settings, deleting accounts).
- Roles live in `public.user_roles` and are checked on the server for every page and action, and again inside every database function. Normal users get "no permission" even if they call the database directly.
- Sections: Overview, Users, Subscriptions (with plan editor), AI Usage, Templates & Content, Analytics (CSV export), Settings (branding, maintenance mode, site banner, AI switch and cost rates), Activity Logs (every admin change, can't be edited or deleted).
- All numbers come from the database. Payments are not connected yet, so payment and revenue figures show $0 until that phase.
- Admins can see account details and counts, but never the content of anyone's CVs or cover letters.

## Phase 10 — Subscriptions and payments

- Plans: Free, Premium, Pro — monthly or yearly. Prices are set in **Admin → Subscriptions → Plans**: USD prices (Stripe) and separate PKR prices (Safepay).
- **No AI credits and no AI daily limits.** AI access depends only on the plan. (A short per-minute rate limit stays, only to stop abuse.)
- Two gateways:
  - **Safepay** (Pakistan, PKR): local cards, bank account and wallets. Plans are paid in advance and never charged automatically; customers see a reminder and a Renew button before the end date.
  - **Stripe** (international, USD): card subscriptions that renew automatically. Customers can turn renewal off, turn it back on, and update their card on Stripe's secure page.
- Security:
  - A payment only counts after the server confirms it with the gateway's API.
  - Webhook signatures are checked, and old or replayed Stripe events are rejected.
  - Duplicate events and repeat visits to the return page never apply a payment twice.
  - Card details never touch this app.
  - Only the server (service role) can write billing data; users can only read their own.
- Plan changes: upgrades start immediately (unused days become extra days on Safepay; Stripe credits unused time). Downgrades start when the paid period ends. A failed card renewal keeps the plan on for a grace period (3 days by default).
- Customer pages: `/checkout`, `/dashboard/billing` (plan, renewal date, usage, payment history), `/invoices/INV-…` (printable invoice) and `/billing/return` (payment result).
- Every successful payment creates a numbered invoice (`INV-2026-000001`) with your business details from **Admin → Settings → Payments & invoices**.

## Phase 12 — Testing, security audit and launch preparation

- All test tools are now inside the project (`tests/`, `supabase/tests/`), runnable with `npm run test:all` ([docs/TESTING.md](docs/TESTING.md)).
- Security hardening: migration 010 (private photo listing, shared AI abuse limit, refund recording), safer redirects, Content-Security-Policy and HSTS.
- PDFs: long CVs shrink up to 15% to fit one page, and the editor warns when a CV is too long. Readability raised across templates.
- Production tools: `/api/health`, server error alerts (`ERROR_WEBHOOK_URL`), the Launch readiness panel in Admin → Settings, and tested backup and restore scripts.
- SEO: social preview image, manifest, structured data, all templates in the sitemap.
- New pages: `/refunds` and `/cookies`; Privacy Policy and Terms rewritten.
- See [docs/PRODUCTION-READINESS-REPORT.md](docs/PRODUCTION-READINESS-REPORT.md).
