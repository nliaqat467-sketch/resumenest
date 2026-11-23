import type { BillingSubscription, Gateway } from "@/types/billing";
import type { BillingInterval, PricingPlan } from "@/types/plans";

/**
 * What a checkout will do — for display only. The database (billing_create_checkout)
 * makes the real decision with the same rules, so the screen and the charge always agree.
 */
export type ChangeKind = "new" | "renewal" | "upgrade" | "downgrade" | "blocked";

export interface ChangePreview {
  kind: ChangeKind;
  /** When the new plan starts (null = now). */
  startsAt: string | null;
  message: string;
}

const monthlyUsd = (plan: PricingPlan | undefined, interval: BillingInterval) => (plan ? plan.price[interval] : 0);
export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso)) : "";

export function previewChange(opts: {
  sub: BillingSubscription | null;
  effectivePlan: PricingPlan | undefined;
  target: PricingPlan;
  interval: BillingInterval;
  gateway: Gateway;
  now?: number;
}): ChangePreview {
  const { sub, effectivePlan, target, interval, gateway } = opts;
  const now = opts.now ?? Date.now();
  const end = sub?.current_period_end ? Date.parse(sub.current_period_end) : 0;
  const paidRunning = Boolean(effectivePlan && effectivePlan.tier !== "free" && sub && end > now && (sub.provider === "stripe" || sub.provider === "safepay"));
  const renews = gateway === "stripe" ? "It renews automatically; you can turn renewal off anytime." : "Safepay plans don't charge automatically — we'll remind you before it ends so you can renew.";
  if (!paidRunning || !sub || !effectivePlan) return { kind: "new", startsAt: null, message: `${target.name} starts as soon as the payment is confirmed. ${renews}` };

  if (effectivePlan.id === target.id && sub.billing_interval === interval) {
    if (sub.provider === "stripe" && !sub.cancel_at_period_end && sub.status !== "past_due") {
      return { kind: "blocked", startsAt: null, message: `You're already on ${target.name} and it renews automatically on ${fmtDate(sub.current_period_end)}.` };
    }
    return { kind: "renewal", startsAt: sub.current_period_end, message: `This adds another ${interval === "yearly" ? "year" : "month"} after your current period ends on ${fmtDate(sub.current_period_end)}.` };
  }
  if (monthlyUsd(target, interval) > monthlyUsd(effectivePlan, sub.billing_interval)) {
    const extra = gateway === "safepay" ? " The unused days of your current plan are added to the new one as extra days." : " Unused time on your current card plan is credited by Stripe to your next payment.";
    return { kind: "upgrade", startsAt: null, message: `${target.name} starts right away.${extra}` };
  }
  return {
    kind: "downgrade",
    startsAt: sub.current_period_end,
    message:
      gateway === "stripe"
        ? `You keep ${effectivePlan.name} until ${fmtDate(sub.current_period_end)}. ${target.name} starts then, and your card is charged on that day.`
        : `You keep ${effectivePlan.name} until ${fmtDate(sub.current_period_end)}, then ${target.name} starts. You pay now for that period.`,
  };
}
