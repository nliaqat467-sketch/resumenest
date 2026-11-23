import "server-only";
import { aiConfig } from "@/lib/ai/config";
import { paymentsMode, safepayConfig, stripeConfig } from "@/lib/payments/config";

/**
 * Production readiness checks. Reports only yes/no + a hint — never a key or secret value.
 * Shown to super admins (Admin → Settings) and returned by /api/health?detail=1 with the cron secret.
 */
export type CheckLevel = "ok" | "warn" | "error";
export interface ReadinessCheck {
  id: string;
  label: string;
  level: CheckLevel;
  hint: string;
}

export function readinessChecks(env: Record<string, string | undefined> = process.env): ReadinessCheck[] {
  const checks: ReadinessCheck[] = [];
  const add = (id: string, label: string, level: CheckLevel, hint: string) => checks.push({ id, label, level, hint });
  const production = env.NODE_ENV === "production";

  const site = env.NEXT_PUBLIC_SITE_URL ?? "";
  add("site_url", "Public site address (NEXT_PUBLIC_SITE_URL)", !site ? "error" : /^https:\/\//.test(site) ? "ok" : production ? "error" : "warn",
    !site ? "Set it to your domain, e.g. https://yourdomain.com — used in emails, payment return links, sitemap." : /^https:\/\//.test(site) ? site : "Must start with https:// in production.");

  const supa = Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  add("supabase", "Database and sign-in (Supabase URL + anon key)", supa ? "ok" : "error", supa ? "Connected." : "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  add("service_role", "Server key (SUPABASE_SERVICE_ROLE_KEY)", env.SUPABASE_SERVICE_ROLE_KEY ? "ok" : "error",
    env.SUPABASE_SERVICE_ROLE_KEY ? "Set (server only)." : "Needed for payments, blocking suspended users and deleting accounts.");

  const ai = aiConfig();
  add("ai", "AI provider", ai.configured ? "ok" : "warn", ai.configured ? `${ai.provider} · ${ai.model}` : "Set AI_PROVIDER and AI_API_KEY. Without them AI tools show a 'not switched on' message.");

  const mode = paymentsMode();
  const stripe = stripeConfig();
  const safepay = safepayConfig();
  add("payments_mode", "Payments mode", mode === "live" ? "ok" : production ? "warn" : "ok",
    mode === "live" ? "LIVE — real money." : "TEST — sandbox only, no real money. Switch PAYMENTS_MODE=live after your merchant accounts are approved.");
  add("stripe", "Stripe (USD)", stripe.configured ? "ok" : stripe.keyMismatch ? "error" : "warn",
    stripe.configured ? `Connected (${mode}).` : stripe.keyMismatch ? `The key doesn't match ${mode} mode (sk_test_ for test, sk_live_ for live).` : "Not connected — card payments hidden.");
  add("safepay", "Safepay (PKR)", safepay.configured ? "ok" : "warn", safepay.configured ? `Connected (${safepay.environment}).` : "Not connected — PKR payments hidden.");
  if (!stripe.configured && !safepay.configured) add("no_gateway", "Any payment gateway", "warn", "No gateway connected: nobody can buy a paid plan yet.");

  const cron = env.CRON_SECRET ?? "";
  add("cron", "Daily billing job (CRON_SECRET)", cron.length >= 16 ? "ok" : "warn", cron.length >= 16 ? "Set." : "Set a random secret of 16+ characters and schedule GET /api/cron/billing daily.");
  add("error_alerts", "Error alerts (ERROR_WEBHOOK_URL)", env.ERROR_WEBHOOK_URL ? "ok" : "warn", env.ERROR_WEBHOOK_URL ? "Server errors are sent to your webhook." : "Optional: a Slack/Discord/Teams webhook to get server errors.");
  return checks;
}
