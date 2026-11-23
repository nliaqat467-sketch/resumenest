"use server";

import { revalidatePath } from "next/cache";
import { getAuthUser } from "@/lib/data/dashboard";
import { paymentsStatus, type Gateway } from "@/lib/payments/config";
import { PaymentError, setCancelAtPeriodEnd, startCheckout, stripePortalUrl } from "@/lib/payments/service";
import { getPlatformSettings } from "@/lib/platform/load";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { siteOrigin } from "@/lib/request";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export interface BillingResult {
  ok: boolean;
  url?: string;
  message?: string;
}

const messages: Record<string, string> = {
  plan_not_found: "That plan isn't available.",
  price_not_set: "This plan has no price for that payment method yet.",
  already_subscribed: "You're already on this plan and it renews automatically.",
  account_suspended: "This account is suspended.",
  gateway_unavailable: "This payment method isn't available yet.",
  no_active_subscription: "You don't have a paid plan that can be changed.",
  scheduled_change: "Your plan is already set to change at the end of this period.",
  no_customer: "There is no saved card for this account.",
  not_ready: "Payments aren't set up yet.",
};
const friendly = (error: unknown) => {
  if (error instanceof PaymentError) return messages[error.code] ?? "The payment couldn't be started. Please try again.";
  console.error("[billing]", error);
  return "The payment service didn't respond. Please try again in a minute.";
};

/** Start paying for a plan. Price and plan change type are decided on the server. */
export async function startCheckoutAction(input: { plan: string; interval: string; provider: string }): Promise<BillingResult> {
  if (!isSupabaseConfigured) return { ok: false, message: "Payments aren't set up yet." };
  const user = await getAuthUser();
  if (!user) return { ok: false, message: "Please log in first." };
  const provider = input.provider === "stripe" || input.provider === "safepay" ? (input.provider as Gateway) : null;
  const interval = input.interval === "yearly" ? "yearly" : input.interval === "monthly" ? "monthly" : null;
  if (!provider || !interval || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(input.plan)) return { ok: false, message: "Invalid request." };
  if (!paymentsStatus()[provider]) return { ok: false, message: messages.gateway_unavailable };
  const limited = rateLimit(`checkout:${user.id}`, 8, 10 * 60_000);
  if (!limited.ok) return { ok: false, message: rateLimitMessage(limited.retryAfterSeconds) };
  try {
    const settings = await getPlatformSettings();
    const { url } = await startCheckout({ userId: user.id, email: user.email ?? "", planId: input.plan, interval, provider, origin: await siteOrigin(), appName: settings?.app_name ?? "ResumeNest" });
    return { ok: true, url };
  } catch (error) {
    return { ok: false, message: friendly(error) };
  }
}

/** Turn renewal off (the plan stays until the end of the paid period) or back on. */
export async function setRenewalAction(cancel: boolean): Promise<BillingResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, message: "Please log in first." };
  const limited = rateLimit(`renewal:${user.id}`, 10, 10 * 60_000);
  if (!limited.ok) return { ok: false, message: rateLimitMessage(limited.retryAfterSeconds) };
  try {
    await setCancelAtPeriodEnd(user.id, cancel);
    revalidatePath("/dashboard/billing");
    return { ok: true, message: cancel ? "Renewal turned off. You keep your plan until the end of the paid period." : "Renewal turned back on." };
  } catch (error) {
    return { ok: false, message: friendly(error) };
  }
}

/** Stripe's secure page to update the card. */
export async function cardPortalAction(): Promise<BillingResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, message: "Please log in first." };
  try {
    return { ok: true, url: await stripePortalUrl(user.id, `${await siteOrigin()}/dashboard/billing`) };
  } catch (error) {
    return { ok: false, message: friendly(error) };
  }
}
