# Maintenance

## Backups {#backups}
**1. Supabase's own backups.** Daily on paid plans. With point-in-time recovery (PITR) you can restore to any minute. Restore from Supabase → Database → Backups.

**2. Your own copy** (recommended weekly, and before every migration):
```bash
SUPABASE_DB_URL="postgresql://postgres.<ref>:<password>@<host>:5432/postgres" npm run backup:db
```
- This writes `backups/db-<date>.dump` and checks the file is readable and contains the main tables.
- Keep backups private: they contain user data.
- Store one copy off your computer, for example in encrypted cloud storage.
- The database URL is in Supabase → Project Settings → Database → Connection string. Use the "Session" pooler or direct connection.

**3. Uploaded photos** (avatars, CV photos) live in Supabase Storage, which isn't included in database backups. Copy them occasionally with the Supabase CLI or S3-compatible access (Storage → Settings → S3 connection).

## Restore test (do this before launch, then every few months)
1. Create a **new, empty** Supabase project and run all migrations on it.
2. Run:
   ```bash
   TARGET_DB_URL="<new project url>" CONFIRM_RESTORE=yes bash scripts/restore-db.sh backups/db-<date>.dump
   ```
3. Check user and CV counts, and that invoice numbers continue correctly. Then sign in with a test account. (Users sign in again after a restore; sessions aren't copied.)

This exact process was tested locally: all row counts matched, the restored user kept their paid plan, the next invoice number continued from the restored ones, and the script refuses to run without `CONFIRM_RESTORE=yes`.

## Monitoring
| What | How |
|---|---|
| Site up / database up | Uptime monitor on `/api/health` (200 = OK, 503 = database unreachable) |
| Server errors | `ERROR_WEBHOOK_URL` alerts and Vercel → Logs (JSON lines with route, message, digest) |
| Configuration | Admin → Settings → Launch readiness, or `/api/health?detail=1` with the cron secret |
| Payments | Stripe / Safepay dashboards → webhook deliveries; Admin → Subscriptions → failed payments |
| AI cost | Admin → AI Usage (set token prices in Settings for correct estimates) |
| Daily job | Vercel → Cron Jobs: `/api/cron/billing` should return 200 |

## Routine tasks
- **Weekly:** check failed payments, unusual AI usage, and error alerts.
- **Monthly:** take a backup and copy it off-site; check Supabase usage (database size, storage, auth emails).
- **Every 3 months:** restore test; update packages (`npm outdated`, then `npm update`, run tests, deploy); rotate the cron secret.

## Rotating a secret key
1. Create the new key in the provider's dashboard.
2. Update it in Vercel and redeploy.
3. Delete the old key.

For Stripe and Safepay webhook secrets, create the new endpoint first, switch, then delete the old one.

## If something goes wrong
| Problem | Do this |
|---|---|
| Bad deploy | Vercel → Deployments → previous deployment → **Promote** (instant rollback) |
| Need time to fix | Admin → Settings → Maintenance mode on (admins can still use the site) |
| AI costs spike | Admin → Settings → AI tools off |
| Payments failing | Check gateway status pages and webhook deliveries; customers keep their plan during the grace period |
| Data loss | Restore from a Supabase backup (PITR) or your own dump into a new project, then point the app at it |
| Suspected leaked key | Rotate it immediately (see above); check the admin activity logs |
