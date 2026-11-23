# Deployment (Vercel + Supabase)

> **Do not switch payments to live until your merchant accounts are approved and tested.** Everything below works in test mode first.

## 1. Production database
1. Create a **new** Supabase project for production (separate from testing). Choose the region closest to your users; for Pakistan, Singapore (`ap-southeast-1`) or Mumbai (`ap-south-1`).
2. Run all migrations in order (SQL editor or `supabase db push`).
3. **Authentication → URL Configuration:**
   - Site URL: `https://yourdomain.com`
   - Redirect URL: `https://yourdomain.com/auth/confirm`
4. **Authentication → Providers → Email:**
   - Keep "Confirm email" on.
   - Minimum password length 8, requiring upper and lower case, digits and symbols.
5. **Authentication → Emails → SMTP:** add your own email sender (Resend, Brevo, Postmark, or your Hostinger mailbox SMTP). Supabase's built-in email is only for testing.
6. Optional: email templates from `SETUP-PHASE-3.md` (section 5).
7. **Backups:** Supabase Pro includes daily backups. Turn on point-in-time recovery if you can.

## 2. Hosting on Vercel
1. Put the project in a private GitHub repository. `.env.local` must **not** be committed.
2. Vercel → **Add New Project** → import the repository. The Next.js framework is detected automatically.
3. Add every variable from [ENVIRONMENT.md](ENVIRONMENT.md), keeping `PAYMENTS_MODE=test` for now.
4. Deploy. Vercel gives you a `*.vercel.app` address to test.
5. `vercel.json` already schedules the daily billing job. Vercel sends `CRON_SECRET` automatically.

## 3. Domain and HTTPS
1. Vercel → Project → **Settings → Domains** → add `yourdomain.com` and `www.yourdomain.com`.
2. At your domain registrar, add the DNS records Vercel shows (an A record and a CNAME).
3. Vercel creates the HTTPS certificate automatically. All traffic is HTTPS, and the app sends HSTS so browsers always use HTTPS.
4. Set `NEXT_PUBLIC_SITE_URL=https://yourdomain.com` and redeploy.
5. Update Supabase's Site URL and redirect URL to the real domain.

## 4. Google sign-in (optional) {#google-sign-in}
1. Google Cloud Console → **APIs & Services → Credentials → OAuth client ID** (Web).
2. Set the authorized redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Supabase → **Authentication → Providers → Google**: paste the client ID and secret, then enable it.
4. Set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` and redeploy.

## 5. AI
- Set `AI_PROVIDER`, `AI_API_KEY` and, optionally, `AI_MODEL`.
- In **Admin → Settings → AI configuration**, enter the token prices so cost estimates are correct.

## 6. Payments
Follow [PAYMENTS.md](PAYMENTS.md). Stay in test mode until a full sandbox payment works with each gateway.

## 7. Monitoring
- **Uptime:** point a free monitor (UptimeRobot, Better Stack) at `https://yourdomain.com/api/health`. It returns 200 when the site and database are up, and 503 if the database is down.
- **Errors:** set `ERROR_WEBHOOK_URL` to receive server errors in Slack or Discord. All errors are also in Vercel → Logs as JSON lines.
- **Payments:** Stripe and Safepay dashboards show webhook delivery. Failed deliveries are retried by the gateway.

## 8. Final check before you announce
Work through [LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md).

## Updating the live site
1. Test changes locally and run the tests ([TESTING.md](TESTING.md)).
2. If there is a new migration, take a backup first ([MAINTENANCE.md](MAINTENANCE.md)), then run it on production **before** deploying the code that needs it.
3. Push to GitHub. Vercel deploys automatically. If something breaks, use Vercel → Deployments → **Promote** on the previous deployment (instant rollback).
