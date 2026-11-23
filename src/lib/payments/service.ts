import "server-only";
import { paymentsStatus, type Gateway } from "@/lib/payments/config";
import { amountMatches, checkoutUrl, createPassport, createTracker, fetchTracker } from "@/lib/payments/safepay";
import { stripe, type StripeInvoice, type StripeSubscription } from "@/lib/payments/stripe";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Payment flows. Every state change goes through a database function (billing_*) that only
 * the service role may call. A payment is applied only after it has been confirmed with the
 * gateway's own API using our secret key. Applying is idempotent (same gateway id = no-op).
 */

type Db = NonNullable<ReturnType<typeof createSupabaseAdminClient>>;
type RpcResult<T> = { data: T | null; error: { message: string; code?: string } | null };

function db(): Db {
  const client = createSupabaseAdminClient();
  if (!client) throw new PaymentError("not_ready", "Payments need SUPABASE_SERVICE_ROLE_KEY on the server.");
  return client;
}
async function rpc<T>(client: Db, name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = (await (client.rpc as unknown as (n: string, a: Record<string, unknown>) => Promise<RpcResult<T>>)(name, args));
  if (error) throw new PaymentError(error.message.match(/[a-z_]+/)?.[0] ?? "db_error", error.message);
  return data as T;
}

export class PaymentError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export interface CheckoutRow {
  id: string;
  user_id: string;
  plan: string;
  billing_interval: "monthly" | "yearly";
  kind: "new" | "renewal" | "upgrade" | "downgrade";
  provider: Gateway;
  amount: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "canceled" | "expired";
  provider_ref: string | null;
  provider_subscription_id: string | null;
  failure_reason: string | null;
}

async function getCheckout(client: Db, id: string): Promise<CheckoutRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await client.from("checkout_sessions" as never).select("*").eq("id", id).maybeSingle();
  return data ? ({ ...(data as CheckoutRow), amount: Number((data as CheckoutRow).amount) } as CheckoutRow) : null;
}

/* ------------------------------------------------------------------ */
/* Start a checkout                                                   */
/* ------------------------------------------------------------------ */
export async function startCheckout(input: { userId: string; email: string; planId: string; interval: "monthly" | "yearly"; provider: Gateway; origin: string; appName: string }): Promise<{ url: string; checkoutId: string }> {
  const status = paymentsStatus();
  if (!status[input.provider]) throw new PaymentError("gateway_unavailable", "This payment method isn't available yet.");
  const client = db();
  const quote = await rpc<{
    id: string; plan_name: string; kind: CheckoutRow["kind"]; amount: number; currency: string; starts_at: string | null;
    provider_customer_id: string | null; current_provider: string; current_provider_subscription_id: string | null;
  }>(client, "billing_create_checkout", { p_user: input.userId, p_plan: input.planId, p_interval: input.interval, p_provider: input.provider });

  const back = (extra: string) => `${input.origin}/billing/return?provider=${input.provider}&checkout=${quote.id}${extra}`;

  if (input.provider === "safepay") {
    const tracker = await createTracker(Number(quote.amount), quote.id);
    await rpc(client, "billing_attach_ref", { p_checkout: quote.id, p_ref: tracker });
    const tbt = await createPassport();
    return { checkoutId: quote.id, url: checkoutUrl(tracker, tbt, back(""), back("&canceled=1")) };
  }

  // Stripe: a subscription that renews automatically. Renewals/downgrades start billing when the paid period ends.
  const startsAt = quote.starts_at ? Date.parse(quote.starts_at) : 0;
  const delayed = (quote.kind === "downgrade" || quote.kind === "renewal") && startsAt > Date.now() + 48 * 3600_000;
  const meta = { checkout_id: quote.id, user_id: input.userId, plan: input.planId, interval: input.interval };
  const session = await stripe.createCheckoutSession(
    {
      mode: "subscription",
      client_reference_id: quote.id,
      ...(quote.provider_customer_id?.startsWith("cus_") ? { customer: quote.provider_customer_id } : { customer_email: input.email }),
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: Math.round(Number(quote.amount) * 100),
            recurring: { interval: input.interval === "yearly" ? "year" : "month" },
            product_data: { name: `${input.appName} ${quote.plan_name} (${input.interval})` },
          },
        },
      ],
      metadata: meta,
      subscription_data: { metadata: meta, ...(delayed ? { trial_end: Math.floor(startsAt / 1000) } : {}) },
      success_url: back("&session_id={CHECKOUT_SESSION_ID}"),
      cancel_url: back("&canceled=1"),
    },
    `checkout-${quote.id}`,
  );
  if (!session.url) throw new PaymentError("gateway_error", "Stripe didn't return a checkout page.");
  await rpc(client, "billing_attach_ref", { p_checkout: quote.id, p_ref: session.id });
  return { checkoutId: quote.id, url: session.url };
}

/* ------------------------------------------------------------------ */
/* Confirm payments (shared by the return page and webhooks)          */
/* ------------------------------------------------------------------ */
export type ConfirmResult = { state: "paid" | "pending" | "failed" | "canceled" | "scheduled"; invoiceNumber?: string; message?: string };

/** Safepay: ask Safepay whether this checkout's tracker is paid, then apply. */
export async function confirmSafepay(checkoutId: string): Promise<ConfirmResult> {
  const client = db();
  const co = await getCheckout(client, checkoutId);
  if (!co || co.provider !== "safepay" || !co.provider_ref) return { state: "failed", message: "Payment not found." };
  if (co.status === "paid") return { state: "paid", invoiceNumber: await invoiceFor(client, co.provider_ref) };
  const tracker = await fetchTracker(co.provider_ref);
  if (!tracker.paid) return { state: co.status === "failed" ? "failed" : "pending", message: co.failure_reason ?? undefined };
  if ((tracker.currency && tracker.currency !== "PKR") || !amountMatches(tracker, co.amount) || (tracker.orderId && tracker.orderId !== co.id)) {
    await rpc(client, "billing_record_failure", { p_checkout: co.id, p_payment_ref: `${co.provider_ref}:mismatch`, p_reason: "Paid amount didn't match the plan price. Contact support." });
    return { state: "failed", message: "The paid amount didn't match. Please contact support." };
  }
  const result = await rpc<{ status: string; invoice_number?: string; stripe_cancel_now?: string | null; stripe_cancel_at_period_end?: string | null }>(client, "billing_apply_payment", {
    p_checkout: co.id, p_payment_ref: co.provider_ref, p_amount: co.amount, p_currency: "PKR",
  });
  await stopOldStripe(result);
  return { state: "paid", invoiceNumber: result.invoice_number ?? undefined };
}

async function invoiceFor(client: Db, paymentRef: string): Promise<string | undefined> {
  const { data: pay } = await client.from("payments" as never).select("id").eq("provider_payment_id", paymentRef).maybeSingle();
  if (!pay) return undefined;
  const { data: inv } = await client.from("invoices" as never).select("number").eq("payment_id", (pay as { id: string }).id).maybeSingle();
  return (inv as { number: string } | null)?.number;
}

/** After switching away from a Stripe subscription, stop it at Stripe too. */
async function stopOldStripe(result: { stripe_cancel_now?: string | null; stripe_cancel_at_period_end?: string | null }) {
  try {
    if (result.stripe_cancel_now) await stripe.cancelNow(result.stripe_cancel_now);
    if (result.stripe_cancel_at_period_end) await stripe.setCancelAtPeriodEnd(result.stripe_cancel_at_period_end, true);
  } catch (error) {
    // The new plan is already paid and active; log so an admin can stop the old one by hand if Stripe was unreachable.
    console.error("[payments] couldn't stop the previous Stripe subscription", error);
  }
}

/** Stripe: apply a paid invoice (first payment or automatic renewal). */
async function applyStripeInvoice(client: Db, invoice: StripeInvoice): Promise<ConfirmResult> {
  if (invoice.status !== "paid" || !invoice.subscription) return { state: "pending" };
  if (invoice.total <= 0) return { state: "scheduled" }; // $0 invoice at the start of a delayed subscription
  const sub = await stripe.getSubscription(invoice.subscription);
  const checkoutId = sub.metadata?.checkout_id;
  const co = checkoutId ? await getCheckout(client, checkoutId) : null;
  if (!co || co.provider !== "stripe" || co.user_id !== sub.metadata?.user_id) throw new PaymentError("checkout_not_found", "Stripe subscription isn't linked to a checkout.");
  const result = await rpc<{ status: string; invoice_number?: string; stripe_cancel_now?: string | null; stripe_cancel_at_period_end?: string | null }>(client, "billing_apply_payment", {
    p_checkout: co.id,
    p_payment_ref: invoice.id,
    p_amount: invoice.total / 100,
    p_currency: invoice.currency.toUpperCase(),
    p_period_end: new Date(sub.current_period_end * 1000).toISOString(),
    p_provider_subscription_id: sub.id,
    p_provider_customer_id: sub.customer,
  });
  await stopOldStripe(result);
  return { state: "paid", invoiceNumber: result.invoice_number ?? undefined };
}

/** Stripe checkout finished: subscription either paid now, or scheduled to start at the period end. */
async function applyStripeSession(client: Db, sessionId: string): Promise<ConfirmResult> {
  const session = await stripe.getCheckoutSession(sessionId);
  const co = session.client_reference_id ? await getCheckout(client, session.client_reference_id) : null;
  if (!co || co.provider_ref !== session.id) return { state: "failed", message: "Payment not found." };
  if (session.status !== "complete" || !session.subscription) return { state: co.status === "canceled" ? "canceled" : "pending" };
  const sub = await stripe.getSubscription(session.subscription);
  if (sub.status === "trialing") {
    // Delayed start: nothing charged yet. Remember the change; stop the old Stripe plan from renewing.
    const { data: current } = await client.from("subscriptions").select("provider, provider_subscription_id").eq("user_id", co.user_id).maybeSingle();
    await rpc(client, "billing_mark_scheduled", { p_checkout: co.id, p_provider_subscription_id: sub.id });
    const old = current as { provider?: string; provider_subscription_id?: string | null } | null;
    if (old?.provider === "stripe" && old.provider_subscription_id && old.provider_subscription_id !== sub.id) await stopOldStripe({ stripe_cancel_at_period_end: old.provider_subscription_id });
    return { state: "scheduled" };
  }
  if (!sub.latest_invoice) return { state: "pending" };
  return applyStripeInvoice(client, await stripe.getInvoice(sub.latest_invoice));
}

/** Return page: confirm with the gateway (the redirect itself proves nothing). */
export async function confirmReturn(provider: Gateway, checkoutId: string, userId: string, opts: { sessionId?: string | null; canceled?: boolean }): Promise<ConfirmResult> {
  const client = db();
  const co = await getCheckout(client, checkoutId);
  if (!co || co.user_id !== userId || co.provider !== provider) return { state: "failed", message: "Payment not found." };
  if (opts.canceled && co.status === "pending") {
    // Only close it if the gateway agrees nothing was paid.
    const check = provider === "safepay" ? await confirmSafepay(co.id) : await applyStripeSession(client, co.provider_ref ?? "");
    if (check.state === "paid" || check.state === "scheduled") return check;
    await rpc(client, "billing_cancel_checkout", { p_checkout: co.id, p_user: userId });
    return { state: "canceled" };
  }
  if (provider === "safepay") return confirmSafepay(co.id);
  if (co.status === "paid") return { state: "paid" };
  if (!co.provider_ref || (opts.sessionId && opts.sessionId !== co.provider_ref)) return { state: "failed", message: "Payment not found." };
  return applyStripeSession(client, co.provider_ref);
}

/* ------------------------------------------------------------------ */
/* Webhooks                                                           */
/* ------------------------------------------------------------------ */
/** Runs once per gateway event id; repeated deliveries are skipped. Throws → gateway retries later. */
async function once(provider: Gateway, eventId: string, type: string, work: () => Promise<string>): Promise<string> {
  const client = db();
  const fresh = await rpc<boolean>(client, "billing_claim_event", { p_provider: provider, p_event_id: eventId, p_type: type });
  if (!fresh) return "duplicate";
  let result: string;
  try {
    result = await work();
  } catch (error) {
    await rpc(client, "billing_release_event", { p_provider: provider, p_event_id: eventId }).catch(() => {});
    throw error;
  }
  await rpc(client, "billing_finish_event", { p_provider: provider, p_event_id: eventId, p_result: result });
  return result;
}

export async function handleStripeEvent(event: { id: string; type: string; data?: { object?: { id?: string } } }): Promise<string> {
  const objectId = event.data?.object?.id ?? "";
  return once("stripe", event.id, event.type, async () => {
    const client = db();
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        return (await applyStripeSession(client, objectId)).state;
      case "invoice.paid":
        return (await applyStripeInvoice(client, await stripe.getInvoice(objectId))).state;
      case "invoice.payment_failed": {
        const invoice = await stripe.getInvoice(objectId);
        if (!invoice.subscription) return "ignored";
        const checkout = await rpc<string | null>(client, "billing_checkout_by_subscription", { p_provider_subscription_id: invoice.subscription });
        if (!checkout) return "unknown_subscription";
        const reason = typeof invoice.payment_intent === "object" && invoice.payment_intent?.last_payment_error?.message ? invoice.payment_intent.last_payment_error.message : "Card payment failed";
        await rpc(client, "billing_record_failure", { p_checkout: checkout, p_payment_ref: invoice.id, p_reason: reason, p_provider_subscription_id: invoice.subscription });
        return "failed_recorded";
      }
      case "customer.subscription.updated": {
        const sub: StripeSubscription = await stripe.getSubscription(objectId);
        await rpc(client, "billing_sync_cancel_flag", { p_provider_subscription_id: sub.id, p_cancel: sub.cancel_at_period_end });
        return "synced";
      }
      case "customer.subscription.deleted":
        await rpc(client, "billing_subscription_ended", { p_provider_subscription_id: objectId });
        return "ended";
      default:
        return "ignored";
    }
  });
}

/** Safepay webhook: we only take the tracker id from it, then ask Safepay for the real status. */
export async function handleSafepayEvent(rawBody: string): Promise<string> {
  const tracker = rawBody.match(/track_[A-Za-z0-9-]+/)?.[0];
  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    /* signature already checked */
  }
  const type = String(parsed.type ?? (parsed.data as Record<string, unknown> | undefined)?.type ?? "event").slice(0, 100);
  if (!tracker) return "ignored";
  const eventId = String(parsed.token ?? parsed.id ?? `${type}:${tracker}`).slice(0, 200);
  return once("safepay", eventId, type, async () => {
    const client = db();
    const { data } = await client.from("checkout_sessions" as never).select("id, status").eq("provider_ref", tracker).maybeSingle();
    const co = data as { id: string; status: string } | null;
    if (!co) return "unknown_tracker";
    const result = await confirmSafepay(co.id);
    if (result.state === "pending" && /fail/i.test(type)) {
      await rpc(client, "billing_record_failure", { p_checkout: co.id, p_payment_ref: `${tracker}:failed:${eventId}`, p_reason: "Payment was declined" });
      return "failed_recorded";
    }
    return result.state;
  });
}

/* ------------------------------------------------------------------ */
/* Customer actions                                                   */
/* ------------------------------------------------------------------ */
export async function setCancelAtPeriodEnd(userId: string, cancel: boolean): Promise<void> {
  const client = db();
  const { data } = await client.from("subscriptions").select("provider, provider_subscription_id").eq("user_id", userId).maybeSingle();
  const sub = data as { provider?: string; provider_subscription_id?: string | null } | null;
  // Stripe first: if Stripe can't be updated, nothing changes here (no false "cancelled" message).
  if (sub?.provider === "stripe" && sub.provider_subscription_id) {
    if (!paymentsStatus().stripe) throw new PaymentError("gateway_unavailable", "Stripe isn't connected right now. Please try again later.");
    await stripe.setCancelAtPeriodEnd(sub.provider_subscription_id, cancel);
  }
  await rpc(client, "billing_set_cancel", { p_user: userId, p_cancel: cancel });
}

export async function stripePortalUrl(userId: string, returnUrl: string): Promise<string> {
  if (!paymentsStatus().stripe) throw new PaymentError("gateway_unavailable", "Stripe isn't connected.");
  const client = db();
  const { data } = await client.from("subscriptions").select("provider_customer_id").eq("user_id", userId).maybeSingle();
  const customer = (data as { provider_customer_id?: string | null } | null)?.provider_customer_id;
  if (!customer?.startsWith("cus_")) throw new PaymentError("no_customer", "There is no saved card for this account.");
  return (await stripe.createPortalSession(customer, returnUrl)).url;
}

export async function runHousekeeping(): Promise<Record<string, number>> {
  return rpc<Record<string, number>>(db(), "billing_expire_due");
}
