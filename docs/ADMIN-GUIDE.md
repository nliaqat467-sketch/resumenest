# Admin guide

Sign in at **/admin/login** with an account that has an admin role. Admins with a role also see an "Admin Panel" link in their dashboard.

## Roles
| Role | Can do |
|---|---|
| Support | View everything (users, payments, AI usage, logs); export CSV |
| Admin | + suspend and reactivate users, change a user's plan by hand, edit templates, categories and cover letter templates |
| Super Admin | + roles, plans and prices, platform settings, delete accounts, record refunds |

Nobody can change their own role or suspend themselves, and there is always at least one super admin.

## Sections
- **Overview:** live numbers: users, paid plans, monthly and yearly recurring revenue (MRR/ARR), payments, failed payments. Revenue is shown in USD; PKR is converted at the rate in Settings.
- **Users:**
  - Search and filter users, then open one to see their profile, plan, usage counts and activity.
  - Actions: suspend (blocks sign-in and AI), reactivate, change role, change plan by hand (marked "Set by support", no payment taken), delete (type the email to confirm).
  - Admins never see the content of CVs or cover letters.
- **Subscriptions:**
  - Plans editor: prices in USD and PKR, features, CV and PDF limits, visibility, badge.
  - Lists of subscriptions and payment history with invoice numbers and **Mark refunded**.
- **AI Usage:** requests, failures, tokens, estimated cost, top users and unusual usage. There are no AI credits or daily limits; use **Settings → AI tools on/off** to stop all AI at once if costs spike.
- **Templates:** rename, recategorise, switch between Free and Premium, hide, or add a styled version of an existing design; manage categories and cover letter templates.
- **Analytics:** growth, revenue, conversion and plan performance, with CSV export.
- **Settings:**
  - **Launch readiness** checklist.
  - Branding: name, tagline, support email, logo.
  - Maintenance mode, with a message for visitors (admins can still use the site).
  - Site-wide banner.
  - AI configuration.
  - **Payments & invoices:** business name, address and tax ID printed on invoices; PKR rate for reports; reminder days; grace period.
- **Activity Logs:** every admin change, showing who, when and what changed. Entries can't be edited or deleted.

## Common tasks
| Task | Where |
|---|---|
| Give a customer a free month | Users → user → Subscription: plan Premium, status active, end date in a month |
| Customer asks for a refund | Refund in the gateway dashboard, then Subscriptions → Mark refunded |
| Stop AI because of a cost spike | Settings → AI configuration → AI tools on (off) |
| Big update | Settings → Maintenance mode on, deploy, check, off |
| Change a price | Subscriptions → Plans → edit (the pricing page updates within seconds) |
