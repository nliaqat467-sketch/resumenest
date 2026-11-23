import "server-only";
import { safepayConfig } from "@/lib/payments/config";

/**
 * Safepay REST client (no SDK dependency). Hosted checkout:
 *   1. create a payment tracker (server, secret key),
 *   2. create a short-lived passport token (server),
 *   3. send the customer to Safepay's hosted page,
 *   4. confirm the payment by fetching the tracker from Safepay (server) — never from the redirect alone.
 */
export class SafepayError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const { host, secretKey } = safepayConfig();
  const response = await fetch(`${host}${path}`, {
    method,
    headers: { "Content-Type": "application/json", "X-SFPY-MERCHANT-SECRET": secretKey },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const json = (await response.json().catch(() => ({}))) as { status?: { errors?: string[]; message?: string } };
  if (!response.ok) throw new SafepayError(json.status?.errors?.join(", ") || json.status?.message || `Safepay error ${response.status}`, response.status);
  return json as T;
}

/** Safepay amounts are in the lowest unit (paisa) unless SAFEPAY_AMOUNT_UNIT=rupee. */
export const toSafepayAmount = (rupees: number) => (safepayConfig().amountUnit === "paisa" ? Math.round(rupees * 100) : Math.round(rupees * 100) / 100);

export async function createTracker(rupees: number, orderId: string): Promise<string> {
  const { apiKey } = safepayConfig();
  const res = await call<{ data?: { tracker?: { token?: string } } }>("POST", "/order/payments/v3/", {
    merchant_api_key: apiKey,
    intent: "CYBERSOURCE",
    mode: "payment",
    entry_mode: "raw",
    currency: "PKR",
    amount: toSafepayAmount(rupees),
    metadata: { order_id: orderId },
  });
  const token = res.data?.tracker?.token;
  if (!token || !/^track_[A-Za-z0-9-]+$/.test(token)) throw new SafepayError("Safepay didn't return a payment tracker.", 502);
  return token;
}

export async function createPassport(): Promise<string> {
  const res = await call<{ data?: string }>("POST", "/client/passport/v1/token");
  if (typeof res.data !== "string" || !res.data) throw new SafepayError("Safepay didn't return a checkout token.", 502);
  return res.data;
}

export function checkoutUrl(tracker: string, tbt: string, redirectUrl: string, cancelUrl: string): string {
  const { checkoutUrl: base, environment } = safepayConfig();
  const url = new URL(base);
  url.searchParams.set("env", environment);
  url.searchParams.set("environment", environment);
  url.searchParams.set("tracker", tracker);
  url.searchParams.set("tbt", tbt);
  url.searchParams.set("source", "hosted");
  url.searchParams.set("redirect_url", redirectUrl);
  url.searchParams.set("cancel_url", cancelUrl);
  return url.toString();
}

export interface TrackerStatus {
  paid: boolean;
  state: string;
  /** Amounts found in the tracker (in rupees and in Safepay units), for matching against the checkout. */
  amounts: number[];
  currency: string | null;
  orderId: string | null;
}

/** Find a numeric amount + currency in Safepay's purchase totals, whatever nesting the API uses. */
function findAmounts(value: unknown, out: { amounts: number[]; currency: string | null }) {
  if (!value || typeof value !== "object") return;
  for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
    if (key === "amount" && (typeof v === "number" || (typeof v === "string" && /^\d+(\.\d+)?$/.test(v)))) out.amounts.push(Number(v));
    else if (key === "currency" && typeof v === "string" && !out.currency) out.currency = v.toUpperCase();
    else if (typeof v === "object") findAmounts(v, out);
  }
}

export async function fetchTracker(tracker: string): Promise<TrackerStatus> {
  if (!/^track_[A-Za-z0-9-]+$/.test(tracker)) throw new SafepayError("Invalid tracker.", 400);
  const res = await call<{ data?: { tracker?: { state?: string; purchase_totals?: unknown; metadata?: { order_id?: string } } } }>(
    "GET",
    `/reporter/api/v1/payments/${encodeURIComponent(tracker)}`,
  );
  const t = res.data?.tracker;
  const found = { amounts: [] as number[], currency: null as string | null };
  findAmounts(t?.purchase_totals, found);
  return { paid: t?.state === "TRACKER_ENDED", state: t?.state ?? "UNKNOWN", amounts: found.amounts, currency: found.currency, orderId: t?.metadata?.order_id ?? null };
}

/** True when one of the tracker's amounts equals the expected price (in rupees or paisa). */
export const amountMatches = (status: TrackerStatus, rupees: number) =>
  status.amounts.some((a) => Math.abs(a - rupees) < 0.005 || Math.abs(a - Math.round(rupees * 100)) < 0.5);
