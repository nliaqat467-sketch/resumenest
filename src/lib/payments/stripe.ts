import "server-only";
import { stripeConfig } from "@/lib/payments/config";

/**
 * Minimal Stripe REST client (no SDK dependency). The API version is pinned so the
 * fields we read stay stable. Webhooks are only used as a signal: every object is
 * fetched again from Stripe with our secret key before it is trusted.
 */
const API = "https://api.stripe.com/v1";
const VERSION = "2024-06-20";

export class StripeError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

/** Encode nested params the way Stripe expects: a[b][0][c]=v */
export function formEncode(params: Record<string, unknown>, prefix = ""): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (Array.isArray(value)) value.forEach((v, i) => out.push(...(typeof v === "object" ? formEncode(v as Record<string, unknown>, `${name}[${i}]`) : [`${encodeURIComponent(`${name}[${i}]`)}=${encodeURIComponent(String(v))}`])));
    else if (typeof value === "object") out.push(...formEncode(value as Record<string, unknown>, name));
    else out.push(`${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`);
  }
  return out;
}

async function call<T>(method: "GET" | "POST" | "DELETE", path: string, params?: Record<string, unknown>, idempotencyKey?: string): Promise<T> {
  const { secretKey } = stripeConfig();
  const body = params ? formEncode(params).join("&") : "";
  const url = method === "POST" || !body ? `${API}${path}` : `${API}${path}?${body}`;
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Stripe-Version": VERSION,
      ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: method === "POST" ? body : undefined,
    cache: "no-store",
  });
  const json = (await response.json().catch(() => ({}))) as { error?: { message?: string; code?: string } };
  if (!response.ok) throw new StripeError(json.error?.message ?? `Stripe error ${response.status}`, response.status, json.error?.code);
  return json as T;
}

export interface StripeCheckoutSession {
  id: string;
  url: string | null;
  client_reference_id: string | null;
  status: string;
  payment_status: string;
  subscription: string | null;
  customer: string | null;
  metadata: Record<string, string>;
}
export interface StripeSubscription {
  id: string;
  status: string;
  customer: string;
  current_period_end: number;
  cancel_at_period_end: boolean;
  latest_invoice: string | null;
  metadata: Record<string, string>;
}
export interface StripeInvoice {
  id: string;
  status: string;
  total: number;
  amount_paid: number;
  currency: string;
  customer: string | null;
  subscription: string | null;
  billing_reason: string | null;
  payment_intent?: { last_payment_error?: { message?: string } | null } | string | null;
}

export const stripe = {
  createCheckoutSession: (params: Record<string, unknown>, idempotencyKey: string) => call<StripeCheckoutSession>("POST", "/checkout/sessions", params, idempotencyKey),
  getCheckoutSession: (id: string) => call<StripeCheckoutSession>("GET", `/checkout/sessions/${encodeURIComponent(id)}`),
  getSubscription: (id: string) => call<StripeSubscription>("GET", `/subscriptions/${encodeURIComponent(id)}`),
  getInvoice: (id: string) => call<StripeInvoice>("GET", `/invoices/${encodeURIComponent(id)}`, { expand: ["payment_intent"] }),
  setCancelAtPeriodEnd: (id: string, cancel: boolean) => call<StripeSubscription>("POST", `/subscriptions/${encodeURIComponent(id)}`, { cancel_at_period_end: cancel }),
  /** Stop a subscription now; unused time is credited to the customer's Stripe balance. */
  cancelNow: (id: string) => call<StripeSubscription>("DELETE", `/subscriptions/${encodeURIComponent(id)}`, { prorate: true, invoice_now: true }),
  createPortalSession: (customer: string, returnUrl: string) => call<{ url: string }>("POST", "/billing_portal/sessions", { customer, return_url: returnUrl }),
};
