import "server-only";

/**
 * Payment configuration — read only on the server. Keys come from environment variables
 * and are never sent to the browser or stored in the database.
 *
 *   PAYMENTS_MODE=test  → Stripe test keys (sk_test_) + Safepay sandbox. Real test transactions, no real money.
 *   PAYMENTS_MODE=live  → real payments (sk_live_ + Safepay production).
 *
 * A gateway is "configured" only when all of its keys are present AND match the mode,
 * so a test key can't be used in live mode by mistake (or the other way round).
 */
export type PaymentsMode = "test" | "live";
export type Gateway = "stripe" | "safepay";

export function paymentsMode(): PaymentsMode {
  return process.env.PAYMENTS_MODE === "live" ? "live" : "test";
}

export function stripeConfig() {
  const secretKey = process.env.STRIPE_SECRET_KEY ?? "";
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? "";
  const mode = paymentsMode();
  const keyMatchesMode = mode === "live" ? /^(sk|rk)_live_/.test(secretKey) : /^(sk|rk)_test_/.test(secretKey);
  return { secretKey, webhookSecret, mode, configured: Boolean(secretKey && webhookSecret && keyMatchesMode), keyMismatch: Boolean(secretKey) && !keyMatchesMode };
}

export function safepayConfig() {
  const apiKey = process.env.SAFEPAY_API_KEY ?? "";
  const secretKey = process.env.SAFEPAY_SECRET_KEY ?? "";
  const webhookSecret = process.env.SAFEPAY_WEBHOOK_SECRET ?? "";
  const mode = paymentsMode();
  const host = mode === "live" ? "https://api.getsafepay.com" : "https://sandbox.api.getsafepay.com";
  return {
    apiKey,
    secretKey,
    webhookSecret,
    mode,
    host,
    environment: mode === "live" ? "production" : "sandbox",
    checkoutUrl: process.env.SAFEPAY_CHECKOUT_URL || `${host}/embedded/`,
    amountUnit: process.env.SAFEPAY_AMOUNT_UNIT === "rupee" ? ("rupee" as const) : ("paisa" as const),
    configured: Boolean(apiKey && secretKey && webhookSecret),
  };
}

/** What the UI may know: which gateways can take payments, and whether it's test mode. No secrets. */
export interface PaymentsStatus {
  mode: PaymentsMode;
  stripe: boolean;
  safepay: boolean;
  /** Server can record payments (needs the service-role key). */
  ready: boolean;
}
export function paymentsStatus(): PaymentsStatus {
  const ready = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  return { mode: paymentsMode(), stripe: ready && stripeConfig().configured, safepay: ready && safepayConfig().configured, ready };
}
