# Production readiness report — ResumeNest

**Date:** 22 November 2026 · **Status:** Ready to deploy in **test-payment mode**, once you add your accounts and keys. **Not deployed** (waiting for your approval).

## 1. Test results (all run on 22 Nov 2026)

| Suite | What it covers | Result |
|---|---|---|
| Database (real PostgreSQL 16 + all 10 migrations) | Row Level Security on every table, user isolation, plan limits, admin roles, payments (prices, duplicates, upgrades and downgrades, renewals, grace period, expiry), refunds, storage privacy, AI abuse limit | **244 / 244** |
| Server code | Registration, login and logout, password reset, profile, CVs (save, conflicts, limits, photos), PDF download rules, AI tools (mocked provider), admin permissions, Stripe and Safepay flows (fake gateways), webhooks (signatures, replays, duplicates), cancel and renew, refunds, cron, health endpoint, plan expiry | **233 / 233** (+5 "not configured" checks) |
| Screens (Chromium, mobile and desktop) | Every page: no errors, no sideways scrolling, headings, links; auth screens, onboarding, editor, templates, dashboard, AI screens, PDF rules | **550 / 550** |
| Admin panel | All sections, roles (support / admin / super admin), refunds, audit log | **72 / 72** |
| Billing screens | Checkout, billing page states, return page, invoice | **137 / 137** |
| Device sizes | 27 pages × 10 sizes (320px Android, Galaxy S8, Pixel 7, iPhone SE, iPhone 15 Pro Max, iPad Mini, iPad Pro, laptop, 1920px desktop, phone landscape), with the real security headers | **270 / 270**, no CSP violations |
| PDF (all 36 templates) | One A4 page, nothing outside the edges or cut off, text contrast ≥ 3:1 | **36 / 36** |
| Long CVs | A slightly-too-long CV shrinks to fit; a much-too-long CV shows a clear warning | **4 / 4** |
| TypeScript | All project source | **0 errors** in project code |

**Total: 1,551 automated checks, 0 failures.**

### What I could NOT test here (honest limits)
- **`next build`:** Next.js can't be installed in this environment (no network). The code was checked with TypeScript and bundled with esbuild instead. **Run `npm install && npm run build` once on your computer or on Vercel.**
- **Real services:** I had no real Supabase project, AI key, Stripe or Safepay account, or email. Their behaviour was tested against faithful fakes, and the database against a real local PostgreSQL. A real end-to-end run is in the launch checklist.
- **Real iPhone Safari and Android hardware:** only Chromium is installed here; iPhone and iPad were tested as screen sizes in Chromium.

## 2. Bugs found and fixed in this phase
1. **Expired plans still treated as paid in 6 places.** Premium templates, the AI pre-check, the CV limit display, the dashboard and template selection read the old "status" field. A Safepay plan past its end date kept Premium features in the app until the daily job ran. All 6 now use the database's live plan check. Regression test added.
2. **Anyone could list every user's uploaded photos.** The storage rules allowed listing all files in the avatar and CV-photo buckets. Now only the owner can list their own files; photos still display by link. Fixed in migration 010, with tests.
3. **Login redirect could be tricked into leaving the site** with a hidden tab or backslash character (for example `/<tab>/evil.com`). Hardened, with tests.
4. **Long CVs were silently cut off in the PDF.** Even the sample CV in 3 templates was cut. Now:
   - The PDF shrinks text by up to 15% to fit everything.
   - The editor shows a note when it shrinks, and a clear warning when the CV is too long for one page even after shrinking.
5. **Galaxy template:** bullet points and dates were almost unreadable (dark grey on navy) because the template's own text colour was being ignored. Fixed for all 4 templates affected by the same cause.
6. **Low-contrast text:** dates in 30+ templates, and headings in Mono, Summit and Spark, were under the 3:1 readability minimum. Raised.
7. **AI abuse protection only counted per server copy.** On Vercel it could be bypassed. It's now shared in the database: 12 requests a minute per user. This is abuse protection only; there are still **no credits and no daily limits**.
8. **No way to record refunds:** the Refund Policy promised refunds, but the admin panel had no button. Added **Mark refunded** (super admin; optionally ends the plan; audited).
9. Admin plan editor: added the "expired" status.
10. Editor: a link was too small to tap on phones.
11. The Contact page publicly showed a "placeholder email" developer note. It now shows only to you until a real email is set.
12. Small typing mistakes found by the TypeScript check (no runtime effect).

## 3. Security audit
| Area | Result |
|---|---|
| Authentication | Supabase Auth: email verification required, strong password rules, rate-limited login, sign-up and reset, "remember me", suspended accounts blocked at login (with the service key) and in the app |
| Authorization and roles | Checked on the server **and again in the database** for every admin action; normal users refused even when calling the database directly (tested) |
| Private CVs | Row Level Security: only the owner can read CVs and cover letters; admins see counts only |
| API endpoints | Webhooks signed and verified, cron and health detail protected by a secret, data export only for the owner, admin export only for admins; private pages are `no-store` and `noindex` |
| Input validation | Every server action validates and limits input; the database limits sizes too (CV ≤ 256 KB, letter ≤ 8,000 characters) |
| Database access | RLS on every table (test fails if any table lacks it); all privileged functions use a fixed search path; billing functions callable only by the server |
| Payment webhooks | Signature check, replay window (Stripe), duplicate-event protection, amount and currency must match, test vs live separation, objects re-fetched from the gateway before use |
| Keys and env vars | Secrets only in server-only modules; no secret in browser code (scanned); readiness and health endpoints never print values (tested) |
| Common web attacks | XSS: no unsafe HTML except escaped structured data. Clickjacking: frames denied. CSRF: Next.js server actions check the origin. Open redirect: fixed. Added Content-Security-Policy, HSTS, COOP, nosniff, Referrer-Policy and Permissions-Policy |
| Rate limiting | Login, register, reset, profile, uploads, export, checkout and AI are limited. AI uses the shared database limit; the others use per-server memory plus Supabase Auth's own limits |
| Dependencies | `npm audit` couldn't run here (no network). **Run `npm audit` after `npm install`.** |

## 4. Performance and SEO
- **Speed:**
  - The 6 CV-template fonts are no longer preloaded on every page; they load only when a CV is shown. This is better for mobile.
  - Private pages are never cached by shared caches; the sitemap is cached for an hour; the plan and settings cache was kept.
- **SEO:**
  - Keyword-rich titles and descriptions on the main pages, with canonical links.
  - A social preview image (1200×630), a Twitter card, an Apple icon and a web app manifest.
  - Structured data: software, organization and FAQ.
  - `sitemap.xml` now includes all 36 template pages and the new legal pages.
  - `robots.txt` blocks private areas.
- **Not measured:** Lighthouse scores and bundle size need a real `next build`. Check Lighthouse after the first Vercel deploy.

## 5. Legal and business pages
Written fully, based on what the app really does:
- Privacy Policy, Terms and Conditions, **Refund Policy (new)**, **Cookie Policy (new)**, Contact and About.
- Business name, address and email come from Admin → Settings.

**Decisions I made (please confirm or change):**
- Refunds: 7-day full refund on the first payment; renewals not refunded except errors or duplicates.
- Governing law: Pakistan.
- Minimum age: 13.

**Have a lawyer review these pages before launch.**

## 6. Pending (needs you)
1. Create the production Supabase project, Vercel account and domain; add the environment variables ([ENVIRONMENT.md](ENVIRONMENT.md)).
2. **Merchant accounts:**
   - Safepay (Pakistan).
   - Stripe needs a company registered abroad.
   - Then the sandbox tests in [PAYMENTS.md](PAYMENTS.md). Confirm the two Safepay details there (checkout address and amount unit).
3. Email sending (SMTP) in Supabase; Google sign-in if wanted.
4. AI provider key and token prices.
5. Run `npm install`, `npm run build` and `npm audit` once.
6. Manual checks on a real iPhone and Android phone ([LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md)).
7. Legal review; confirm the refund rules.
8. Your approval to deploy.

## 7. Known issues and limitations
- **"Import your resume"** is still a "coming soon" card. This feature was never built.
- **Phases 7–9** of your original plan were never run as separate phases. If they contained features not covered above, tell me.
- **Custom accent colours:** contrast is checked for each template's default colour. A very light custom colour could still be faint.
- **CVs are one A4 page.** Longer CVs shrink up to 15%, then the editor warns the user to shorten. There is no multi-page PDF.
- Login and sign-up speed limits are kept per server copy (Supabase Auth adds its own). For heavy traffic, move them to Redis/Upstash.
- Uploaded photos aren't in database backups; copy Storage separately ([MAINTENANCE.md](MAINTENANCE.md)).
- The social preview image contains the name "ResumeNest". After renaming, run `npm run brand:images "New Name"`.
- Testimonials on the homepage are labelled as samples. Replace them with real ones when you have them.

## 8. Exact deployment steps
1. `npm install` → `npm run build` → `npm audit` (on your computer; fix anything reported).
2. Create a Supabase production project and run migrations **001 → 010** in order.
3. Supabase Auth settings:
   - Site URL and redirect URL.
   - Email confirmation on, password rules.
   - SMTP.
   - Google sign-in (optional).
4. Push the project to a private GitHub repository (`.env.local` not included).
5. Vercel → import the repository → add all variables from [ENVIRONMENT.md](ENVIRONMENT.md) with `PAYMENTS_MODE=test` → Deploy.
6. Add the domain in Vercel, set the DNS records, and wait for HTTPS. Set `NEXT_PUBLIC_SITE_URL` to the domain and redeploy. Update the Supabase URLs.
7. Register your account and make yourself super admin (SQL in [SETUP.md](SETUP.md)).
8. Admin → Settings: branding, support email, business details. **Launch readiness** should have no red items.
9. Add the Stripe and Safepay webhooks, then run the sandbox test list in [PAYMENTS.md](PAYMENTS.md).
10. Set up the uptime monitor on `/api/health` and `ERROR_WEBHOOK_URL`; take a backup and do the restore test.
11. Work through [LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md) on real phones.
12. When merchant accounts are approved: switch to live keys, set `PAYMENTS_MODE=live`, then make one real purchase and refund it.
13. Submit the sitemap in Google Search Console. Launch.
