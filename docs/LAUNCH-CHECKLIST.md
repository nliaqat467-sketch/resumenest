# Launch checklist

Tick each item on the **live site** before you announce it.

## Configuration
- [ ] Admin → Settings → **Launch readiness**: no red items
- [ ] `NEXT_PUBLIC_SITE_URL` is `https://yourdomain.com`; the padlock shows in the browser
- [ ] Support email, business name and address, and tax ID set in Admin → Settings
- [ ] Plans and prices (USD and PKR) checked in Admin → Subscriptions
- [ ] Legal pages read through, and ideally reviewed by a lawyer: /privacy, /terms, /refunds, /cookies

## Database and backups
- [ ] All 10 migrations applied on the production project
- [ ] You are Super Admin; no test admins left in `user_roles`
- [ ] Supabase backups on (PITR if possible)
- [ ] One manual backup taken and a **restore test** done ([MAINTENANCE.md](MAINTENANCE.md))

## Accounts and email
- [ ] Register with a real email; the verification email arrives from your own SMTP and the link works
- [ ] Log out and log in; "remember me" works
- [ ] Forgot password: the email arrives and the new password works
- [ ] Google sign-in (if enabled)
- [ ] Profile edit, photo upload, data export and account deletion work

## Core product
- [ ] Create a CV, edit it, reload: it's saved
- [ ] Download a PDF on a phone and a computer; open the PDF and check it's complete
- [ ] A Free user's 4th download in a month is blocked with a clear message
- [ ] AI: summary, improve text, AI Resume Generator, cover letter, ATS review (with a Pro test account)
- [ ] ATS Analyzer on a real job description

## Payments (test mode first, then one live purchase)
- [ ] Safepay sandbox purchase → plan active → invoice correct (amount in PKR)
- [ ] Stripe test purchase → plan active → invoice; a renewal creates a second invoice
- [ ] Cancel on the payment page changes nothing; upgrade and downgrade behave as described
- [ ] Webhook deliveries show 200 in both dashboards
- [ ] Switch to live keys and `PAYMENTS_MODE=live`; one real purchase, then refund it and mark it refunded

## Admin
- [ ] Overview numbers look right
- [ ] Suspend a test user (they can't log in), then reactivate
- [ ] Maintenance mode on/off works

## Devices
- [ ] Android phone (Chrome), iPhone (Safari), iPad, desktop (Chrome, Edge, Safari or Firefox)

## Monitoring
- [ ] Uptime monitor on `/api/health`
- [ ] `ERROR_WEBHOOK_URL` set, and a test alert received
- [ ] Vercel cron for `/api/cron/billing` shows a successful run

## Search engines
- [ ] `https://yourdomain.com/robots.txt` and `/sitemap.xml` open
- [ ] Site submitted in Google Search Console (add the sitemap)
- [ ] Share the homepage link in WhatsApp or LinkedIn: the preview image shows
