# Phase 3 setup: Supabase authentication & database

Sign-in, the dashboard and all account features need a Supabase project.
Until the keys below are set, the site still runs, but login/registration show
"Sign-in is not configured yet" and private pages stay locked. Nothing is faked.

---

## 1. Create a Supabase project

1. Go to https://supabase.com → **New project**. Choose a region near your users.
2. Wait until the project is ready.

## 2. Run the database migrations

**Option A: SQL editor (easiest, works from a phone or tablet)**
1. Supabase dashboard → **SQL Editor** → **New query**.
2. Paste the whole file `supabase/migrations/20261122000001_auth_profiles_dashboard.sql` → **Run**.
3. New query → paste `supabase/migrations/20261122000002_avatar_storage.sql` → **Run**.

**Option B: Supabase CLI**
```bash
npx supabase login
npx supabase link --project-ref YOUR-PROJECT-REF
npx supabase db push
```

This creates: `profiles`, `user_preferences`, `user_activity`, `user_onboarding`,
`subscriptions`, `saved_templates`, the sign-up trigger, Row Level Security policies
and the `avatars` storage bucket.

## 3. Environment variables

Copy `.env.example` to `.env.local` and fill in values from **Project Settings → API**:

| Variable | Where | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Your site URL, e.g. `http://localhost:3000` or `https://yourdomain.com` | No |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` / publishable key | No (protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` / secret key | **YES: server only, never commit** |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | `true` only after step 6 | No |

`SUPABASE_SERVICE_ROLE_KEY` is only used to permanently delete an account. Without it,
everything else works and "Delete account" explains that it isn't available yet.

On Vercel/Netlify, add the same variables in the project's environment settings.

## 4. Authentication URL settings

Supabase → **Authentication → URL Configuration**
- **Site URL:** your `NEXT_PUBLIC_SITE_URL`
- **Redirect URLs:** add
  - `http://localhost:3000/auth/confirm`
  - `https://yourdomain.com/auth/confirm` (production)

## 5. Email settings

Supabase → **Authentication → Providers → Email**
- Keep **Confirm email** ON (users must verify their email before logging in).
- Set **Minimum password length** to 8 and require lowercase, uppercase, digits and symbols
  (matches the rules shown in the app).

**Recommended: email templates** (Authentication → Email Templates). These links work even
if the user opens the email on a different device/browser:

- **Confirm signup**
  `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding">Confirm your email</a>`
- **Reset password**
  `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">Reset your password</a>`
- **Change email address**
  `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next=/dashboard/settings">Confirm new email</a>`

(The default templates also work: `/auth/confirm` handles both link styles.)

**Production email:** Supabase's built-in email is rate-limited and meant for testing.
Before launch, add your own SMTP (Authentication → Emails → SMTP Settings), e.g. Resend,
Brevo, Postmark or your hosting mail. You can use your Hostinger mailbox SMTP.

## 6. Google sign-in (optional)

1. Google Cloud Console → **APIs & Services → Credentials → Create OAuth client ID** (Web application).
2. **Authorized redirect URI:** `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`
3. Supabase → **Authentication → Providers → Google** → paste Client ID + Secret → Enable.
4. Set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` and restart.

Until then, the Google button is disabled with a note. It never pretends to sign in.

## 7. Run and check

```bash
npm install
npm run dev
```
1. Open `/register` → create an account → check your inbox → click the link.
2. Complete onboarding → you land on `/dashboard`.
3. Log out → try `/dashboard` → you are sent to `/login`.
4. `/forgot-password` → reset link → new password works.

## 8. Database security tests (optional, local PostgreSQL)

```bash
npm run test:db   # needs psql + a local PostgreSQL you can create databases in
```
Runs the migrations against a throwaway database and checks 47 Row Level Security rules.

## Security notes

- Passwords are handled only by Supabase Auth (hashed); the app never stores them.
- Every private page and action re-checks the user on the server (`supabase.auth.getUser()`),
  not just the middleware.
- Row Level Security limits every table to the owner's rows; users cannot change their
  own plan or email column.
- The service-role key is read only in `src/lib/supabase/admin.ts` (marked `server-only`).
- Sensitive actions are rate-limited (`src/lib/rate-limit.ts`, in-memory per server instance;
  use Redis/Upstash behind the same function when running several instances).

## Phase 4 update

Apply the two new migrations in order (SQL editor or `supabase db push`):

1. `supabase/migrations/20261122000003_template_library.sql` — `templates` and `user_template_selections` tables, RLS, premium trigger, popularity function.
2. `supabase/migrations/20261122000004_template_catalog_seed.sql` — the 36 templates.

No new environment variables are needed.

## Phase 5 update

Run one more migration: `supabase/migrations/20261122000005_resumes.sql`
(creates the `resumes` table, its security rules and the `resume-photos` storage bucket).
No new environment variables are needed.

## Phase 6 update (AI)

1. Run the migration `supabase/migrations/20261122000006_ai_tools.sql`.
2. Add to `.env.local` (and to your hosting provider's environment settings):
   ```
   AI_PROVIDER=anthropic        # or openai, or gemini
   AI_API_KEY=your-secret-key
   AI_MODEL=                    # optional
   ```
3. Restart the app. AI buttons start working for Premium and Pro users (see "Plans update" below).
Keep the key secret: never put it in a variable that starts with NEXT_PUBLIC_.

## Plans update (no AI credits)

Run `supabase/migrations/20261122000007_plans_without_credits.sql` (after 006).
It removes AI credits and adds plan-based access: Free (1 CV, 3 PDFs a month, no AI), Premium (AI writing), Pro (all AI tools).
To test Premium or Pro before payments exist, set a user's plan in Supabase → Table Editor → `subscriptions` → `plan` = premium or pro.

## Phase 11 — Admin panel setup

1. Run `supabase/migrations/20261122000008_super_admin.sql` (after 007).
2. Make yourself the first Super Admin. In Supabase → **Authentication → Users**, copy your user ID, then run in the SQL editor:
   ```sql
   insert into public.user_roles (user_id, role) values ('<your user id>', 'super_admin');
   ```
3. Sign in at `/admin/login`. Add other admins from **Admin → Users → (user) → Role**.
4. Optional but recommended: set `SUPABASE_SERVICE_ROLE_KEY` on the server (never in the browser). It is needed to block sign-in for suspended users and to permanently delete accounts. Without it, suspended users are still blocked inside the app.
5. AI cost estimates: enter your AI provider's per-million-token prices in **Admin → Settings → AI configuration**.

## Phase 10 — Payments setup

1. Run `supabase/migrations/20261122000009_payments.sql` (after 008).
2. Set `SUPABASE_SERVICE_ROLE_KEY` on the server. Payments can't be recorded without it.
3. Keep `PAYMENTS_MODE=test` until everything works. Test mode uses Stripe test keys and the Safepay sandbox: real test transactions, no real money.
4. **Stripe** (customers outside Pakistan, USD). Stripe only accepts businesses registered in a supported country, so you need a company registered abroad, for example in the USA or UK.
   - Stripe dashboard → Developers → API keys: copy the secret key (`sk_test_…`) into `STRIPE_SECRET_KEY`.
   - Developers → Webhooks → add the endpoint `https://YOUR-SITE/api/webhooks/stripe` with these events: `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated` and `customer.subscription.deleted`. Copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
   - Settings → Billing → Customer portal: turn it on (used by the "Update Card" button).
5. **Safepay** (Pakistan, PKR). You need a Safepay merchant account; Safepay decides merchant eligibility.
   - Safepay dashboard (sandbox first) → Developers: copy the API key into `SAFEPAY_API_KEY` and the secret key into `SAFEPAY_SECRET_KEY`.
   - Developers → Endpoints: add `https://YOUR-SITE/api/webhooks/safepay` and copy its shared secret into `SAFEPAY_WEBHOOK_SECRET`.
   - **Test one sandbox payment before going live.** Safepay's public docs don't fully specify two details: the hosted checkout link and whether amounts are in paisa. The code uses `/embedded/` and paisa. If Safepay support tells you otherwise, set `SAFEPAY_CHECKOUT_URL` or `SAFEPAY_AMOUNT_UNIT=rupee`; no code change is needed. Either way, a payment is only accepted after the server confirms the tracker with Safepay.
6. Set `CRON_SECRET` (at least 16 random characters). On Vercel, `vercel.json` already calls `/api/cron/billing` daily. Elsewhere, call `GET /api/cron/billing` once a day with the header `Authorization: Bearer <CRON_SECRET>`. Access is also checked live on every request, so a missed run never gives anyone extra time.
7. In **Admin → Settings → Payments & invoices**, enter your business name, address and NTN for invoices, the PKR rate used in revenue reports, the reminder days and the grace period.
8. In **Admin → Subscriptions → Plans**, check the USD and PKR prices. The PKR prices are placeholders: Premium Rs 1,999/month (Rs 1,499 billed yearly) and Pro Rs 3,999/month (Rs 2,999 billed yearly).
9. Going live: switch to live keys and a live webhook secret, and set `PAYMENTS_MODE=live`. The app refuses test keys in live mode and live keys in test mode.
