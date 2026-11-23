# Environment variables

Put them in `.env.local` on your computer, and in **Vercel → Project → Settings → Environment Variables** for the live site.

**Rules:**
- Only variables starting with `NEXT_PUBLIC_` are sent to the browser. Everything else stays on the server.
- Never put a secret in a `NEXT_PUBLIC_` variable, and never commit `.env.local`.
- After changing a variable on Vercel, redeploy.

| Variable | Required | Secret | What it is / where to get it |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yes | No | Your public address, e.g. `https://yourdomain.com` (no trailing slash). Used in emails, payment return links, the sitemap and social previews. Must be `https://` in production. |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | No | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | No (protected by Row Level Security) | Supabase → Project Settings → API → `anon` / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes for launch | **Yes** | Supabase → Project Settings → API → `service_role` / secret key. Used only on the server for payments, blocking suspended users and deleting accounts. |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | No | No | `true` only after Google sign-in is set up in Supabase |
| `AI_PROVIDER` | For AI tools | No | `anthropic`, `openai` or `gemini` |
| `AI_API_KEY` | For AI tools | **Yes** | From your AI provider's dashboard |
| `AI_MODEL` | No | No | Override the default model. Can also be set in Admin → Settings. |
| `PAYMENTS_MODE` | Yes | No | `test` (sandbox, no real money) or `live`. Keep `test` until your merchant accounts are approved. |
| `STRIPE_SECRET_KEY` | For card payments | **Yes** | Stripe → Developers → API keys. Use `sk_test_…` in test mode and `sk_live_…` in live mode; the app refuses a mismatch. |
| `STRIPE_WEBHOOK_SECRET` | For card payments | **Yes** | Stripe → Developers → Webhooks → your endpoint → Signing secret (`whsec_…`) |
| `SAFEPAY_API_KEY` | For PKR payments | No | Safepay dashboard → Developers |
| `SAFEPAY_SECRET_KEY` | For PKR payments | **Yes** | Safepay dashboard → Developers |
| `SAFEPAY_WEBHOOK_SECRET` | For PKR payments | **Yes** | Safepay → Developers → Endpoints → shared secret |
| `SAFEPAY_CHECKOUT_URL` | No | No | Only if Safepay gives you a different hosted checkout address |
| `SAFEPAY_AMOUNT_UNIT` | No | No | `paisa` (default) or `rupee`. Change only if a sandbox test shows amounts are wrong. |
| `CRON_SECRET` | Yes for launch | **Yes** | Any random string of 16+ characters (e.g. from a password manager). Protects `/api/cron/billing` and the detailed `/api/health` output. |
| `ERROR_WEBHOOK_URL` | Recommended | **Yes** | Slack, Discord or Teams "incoming webhook" address. Server errors are posted there (at most one alert per error per 5 minutes). |

### Where each secret is used
| Secret | Used by |
|---|---|
| Service role key | Payment webhooks, checkout, cancel and renew, admin suspend and delete, account deletion |
| AI key | AI requests (server actions only) |
| Stripe and Safepay keys | `src/lib/payments/*` (server only) |
| Cron secret | `/api/cron/billing`, `/api/health?detail=1` |

### Checking your configuration
- **Admin → Settings → Launch readiness** shows each item as ready or missing, never the values.
- `curl -H "Authorization: Bearer $CRON_SECRET" "https://yourdomain.com/api/health?detail=1"` gives the same list.
