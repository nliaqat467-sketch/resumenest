# Testing

All test tools are in `tests/` and `supabase/tests/`. Run `npm install` first. For the browser tests, also install a browser once with `npx playwright install chromium`.

| Command | What it tests | Last result |
|---|---|---|
| `npm run test:db` | Real PostgreSQL with the real migrations: Row Level Security on every table, plan limits, admin roles, the payment rules (prices, duplicates, upgrades and downgrades, renewals, grace period, expiry), refunds, storage privacy, AI abuse limit | 244 passed, 0 failed |
| `npm run test:server` | The real server code (auth, CVs, AI, admin, payments, webhooks, cron, health) against a fake Supabase and fake Stripe / Safepay / AI servers | 233 + 5 passed |
| `npm run test:ui` | Every page in a real browser (Chromium) on mobile and desktop: no errors, no sideways scrolling, one heading, working links, sign-up/login screens, editor, PDF download rules, admin panel by role, billing screens | 550 + 72 + 137 passed |
| `npm run test:devices` | 27 pages × 10 screen sizes (320px Android → 1920px desktop, iPhone and iPad sizes), with the real security headers (CSP) | 270 passed, no CSP violations |
| `npm run test:pdf` | All 36 templates printed to A4 PDF: one page, nothing outside the edges or cut off, text contrast ≥ 3:1, long CVs shrink to fit or show a warning | 36 + 4 passed |
| Type check (`tests/typecheck`) | TypeScript over all source code | 0 errors in project code (only stand-ins for library types; with `npm install`, use `npm run typecheck`) |

`npm run test:db` needs a local PostgreSQL. It creates and deletes a throwaway database.

### What the automated tests can't cover
These need real accounts and devices, so do them by hand (see [LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md)):
- Real Supabase emails (verification, password reset).
- A real AI provider answer.
- Real Stripe / Safepay sandbox payments.
- Real iPhone Safari (the tests use Chromium with iPhone screen sizes).
- `next build` on your machine.
