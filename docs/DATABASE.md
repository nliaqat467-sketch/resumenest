# Database

The database is **Supabase PostgreSQL**. All structure is in `supabase/migrations/` and must be applied in number order.

## Migrations
| File | Adds |
|---|---|
| 001 auth_profiles_dashboard | Profiles, preferences, onboarding, subscriptions, saved templates, activity log; sign-up trigger |
| 002 avatar_storage | `avatars` storage bucket |
| 003 template_library | Templates table, template selection, premium check |
| 004 template_catalog_seed | The 36 templates |
| 005 resumes | CVs (with version numbers for safe autosave), CV limit, `resume-photos` bucket |
| 006 ai_tools | AI usage log, cover letters |
| 007 plans_without_credits | Removes AI credits; PDF download limits |
| 008 super_admin | Roles, audit log, plans table, platform settings, categories, cover letter templates, payments, admin functions |
| 009 payments | PKR prices, checkouts, webhook events, invoices, billing functions, plan expiry and grace period, **no AI limits** |
| 010 security_hardening | Users can only list their own uploaded photos; shared AI abuse limit (12 per minute) |

## Main tables
| Table | Holds | Who can read | Who can change |
|---|---|---|---|
| `profiles` | Name, email, country, account status | Owner, admins | Owner (name, photo, country only) |
| `resumes` | CV content and design | **Owner only** (admins see counts only) | Owner |
| `cover_letters` | Saved letters | **Owner only** | Owner |
| `subscriptions` | Plan, status, period, gateway | Owner, admins | Server billing functions, admins |
| `plans` | Prices (USD and PKR), features, limits | Everyone | Super admins |
| `checkout_sessions` | Each payment attempt | Owner, admins | Server only |
| `payments` | Successful and failed payments | Owner, admins | Server only |
| `invoices` | Numbered invoices (INV-YYYY-000001) | Owner, admins | Server only |
| `payment_events` | Gateway event IDs (stops duplicates) | Nobody (server only) | Server only |
| `ai_usage`, `pdf_downloads` | Usage counts | Owner, admins | Server functions |
| `user_roles`, `admin_audit_log` | Admin roles and every admin change | Admins | Super admins / functions; the log can't be edited |
| `platform_settings` | Branding, maintenance, AI and billing settings | Everyone (nothing secret) | Super admins |

## Security model
- **Row Level Security is on for every table** (checked by the tests).
- Users can only reach their own rows.
- Money and plan changes happen only in `security definer` functions (`billing_*`). Only the server's service role can call them.
- Admin functions check the role inside the database, so calling them directly doesn't help a normal user.
- The plan that counts is always `effective_plan(user)`. It accounts for:
  - the paid period's end date,
  - a 3-day grace period after a failed card renewal,
  - scheduled downgrades,
  - inactive plans.

  The app reads it through `my_access()` and never from the status column alone.
- Storage: photos are served by their unguessable link. Only the owner can list, replace or delete their files.

## Backups
See [MAINTENANCE.md](MAINTENANCE.md#backups). Short version:
- Supabase makes daily backups (Pro plan: point-in-time recovery).
- `scripts/backup-db.sh` makes your own copy.
- `scripts/restore-db.sh` restores into a new project. This was tested: row counts, plans and invoice numbering all matched after a restore.
