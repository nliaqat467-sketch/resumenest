"use client";

import { motion } from "framer-motion";
import { Check, Minus } from "lucide-react";
import { Fragment, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { chargeFor, formatMoney, pricingComparison, pricingNote, pricingPlans } from "@/config/pricing";
import { cn } from "@/lib/utils";
import type { BillingInterval } from "@/types/plans";

const intervals: { key: BillingInterval; label: string }[] = [
  { key: "monthly", label: "Monthly" },
  { key: "yearly", label: "Yearly" },
];

/** Biggest yearly saving across paid plans, from the live plans (no hard-coded number). */
const yearlySavingNow = () =>
  Math.max(0, ...pricingPlans.filter((plan) => plan.price.monthly > 0).map((plan) => Math.round((1 - plan.price.yearly / plan.price.monthly) * 100)));

/** Pricing cards. Paid plans go to checkout (Stripe in USD or Safepay in PKR). */
export function PricingCards({ showComparison = false }: { showComparison?: boolean }) {
  const [interval, setBillingInterval] = useState<BillingInterval>("monthly");
  const [currency, setCurrency] = useState<"USD" | "PKR">("USD");
  const yearlySaving = yearlySavingNow();
  const hasPkr = pricingPlans.some((p) => p.pricePkr.monthly > 0);

  return (
    <div>
      <div className="flex flex-col items-center gap-3">
        <div role="group" aria-label="Billing period" className="relative inline-flex rounded-full bg-white p-1 shadow-card ring-1 ring-ink/8">
          {intervals.map((item) => {
            const active = interval === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setBillingInterval(item.key)}
                className={cn("relative min-h-11 rounded-full px-6 text-sm font-semibold transition-colors", active ? "text-white" : "text-ink-soft hover:text-ink")}
              >
                {active ? (
                  <motion.span layoutId="billing-pill" transition={{ type: "spring", stiffness: 400, damping: 34 }} className="absolute inset-0 rounded-full bg-ink" />
                ) : null}
                <span className="relative">{item.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-sm text-ink-soft">
          <span className="font-semibold text-brand-pink">Save up to {yearlySaving}%</span> with yearly billing
        </p>
        {hasPkr ? (
          <div role="group" aria-label="Currency" className="inline-flex rounded-full bg-mist p-1 text-xs font-semibold">
            {(["USD", "PKR"] as const).map((c) => (
              <button key={c} type="button" aria-pressed={currency === c} onClick={() => setCurrency(c)} className={cn("min-h-9 rounded-full px-4", currency === c ? "bg-white text-ink shadow-card" : "text-ink-soft")}>
                {c === "USD" ? "US dollars" : "Pakistani rupees"}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className={cn("mx-auto mt-12 grid gap-5 lg:items-center lg:gap-6", pricingPlans.length >= 4 ? "max-w-6xl md:grid-cols-2 xl:grid-cols-4" : "max-w-5xl lg:grid-cols-3")}>
        {pricingPlans.map((plan, index) => {
          const pkr = currency === "PKR" && plan.pricePkr.monthly > 0;
          const shownCurrency = pkr || plan.tier === "free" ? (pkr ? "PKR" : "USD") : "USD";
          const price = shownCurrency === "PKR" ? plan.pricePkr[interval] : plan.price[interval];
          const href = plan.tier === "free" ? plan.href : `${plan.href}&interval=${interval}${shownCurrency === "PKR" ? "&pay=safepay" : ""}`;
          const featured = plan.highlighted;
          return (
            <Reveal key={plan.id} delay={index * 0.08} className="h-full">
              <div
                className={cn(
                  "relative flex h-full flex-col rounded-4xl p-6 transition duration-500 ease-(--ease-premium) hover:-translate-y-1.5 sm:p-8",
                  featured
                    ? "bg-aurora text-white shadow-[0_40px_80px_-30px_rgb(124_58_237/0.7)] ring-1 ring-white/15 lg:py-11"
                    : "bg-white text-ink shadow-card ring-1 ring-ink/8 hover:shadow-lift",
                )}
              >
                {plan.badge ? (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-brand-gradient px-4 py-1 text-xs font-bold text-white shadow-glow">
                    {plan.badge}
                  </span>
                ) : null}

                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-xl font-bold uppercase tracking-wide">{plan.name}</h3>

                </div>
                <p className={cn("mt-1 text-sm", featured ? "text-white/65" : "text-ink-soft")}>{plan.tagline}</p>

                <p className="mt-6 flex items-end gap-1">
                  <motion.span
                    key={`${plan.id}-${interval}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className={cn("font-display font-extrabold tracking-tight", shownCurrency === "PKR" ? "text-4xl" : "text-5xl")}
                  >
                    {formatMoney(price, shownCurrency)}
                  </motion.span>
                  <span className={cn("pb-2 text-sm", featured ? "text-white/60" : "text-ink-soft")}>/ month</span>
                </p>
                <p className={cn("mt-1 h-5 text-xs", featured ? "text-white/50" : "text-ink-soft")}>
                  {price === 0 ? "Free forever" : interval === "yearly" ? `Billed ${formatMoney(chargeFor(plan, "yearly", shownCurrency), shownCurrency)} per year` : "Billed monthly"}
                </p>

                <ul className="mt-6 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm">
                      <span
                        className={cn(
                          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                          featured ? "bg-brand-gradient text-white" : "bg-brand-purple/10 text-brand-purple",
                        )}
                      >
                        <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                      </span>
                      <span className={featured ? "text-white/85" : "text-ink"}>{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button href={href} variant={featured ? "white" : "secondary"} size="lg" className="mt-8 w-full">
                  {plan.cta}
                </Button>
              </div>
            </Reveal>
          );
        })}
      </div>

      <p className="mx-auto mt-8 max-w-xl text-center text-sm text-ink-soft">{pricingNote}</p>

      {showComparison ? <PricingComparison /> : null}
    </div>
  );
}

function Cell({ value, featured }: { value: boolean | string; featured?: boolean }) {
  if (value === true) {
    return (
      <span className={cn("mx-auto flex size-6 items-center justify-center rounded-full", featured ? "bg-brand-gradient text-white" : "bg-brand-purple/10 text-brand-purple")}>
        <Check className="size-3.5" strokeWidth={3} aria-label="Included" />
      </span>
    );
  }
  if (value === false) return <Minus className="mx-auto size-4 text-ink/25" aria-label="Not included" />;
  return <span className="text-sm font-medium text-ink">{value}</span>;
}

/** Full feature comparison. Scrolls sideways inside its own box on small phones (the page itself never does). */
export function PricingComparison() {
  return (
    <Reveal>
      <div className="mx-auto mt-16 max-w-5xl">
        <h3 className="type-h3 text-center text-ink">Compare all features</h3>
        <div className="mt-6 overflow-x-auto rounded-3xl bg-white shadow-card ring-1 ring-ink/8">
          <table className="w-full min-w-[36rem] border-collapse text-left">
            <thead>
              <tr className="border-b border-ink/8">
                <th scope="col" className="sticky left-0 bg-white p-4 text-sm font-semibold text-ink-soft sm:p-5">
                  Features
                </th>
                {pricingPlans.map((plan) => (
                  <th key={plan.id} scope="col" className={cn("p-4 text-center font-display text-sm font-bold uppercase tracking-wide sm:p-5", plan.highlighted ? "bg-brand-purple/5 text-brand-purple" : "text-ink")}>
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pricingComparison().map((group) => (
                <Fragment key={group.group}>
                  <tr>
                    <th colSpan={pricingPlans.length + 1} scope="colgroup" className="bg-mist/60 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-ink-soft sm:px-5">
                      {group.group}
                    </th>
                  </tr>
                  {group.rows.map((row) => (
                    <tr key={row.feature} className="border-b border-ink/5 last:border-0">
                      <th scope="row" className="sticky left-0 bg-white p-4 text-sm font-medium text-ink sm:p-5">
                        {row.feature}
                      </th>
                      {pricingPlans.map((plan) => (
                        <td key={plan.id} className={cn("p-4 text-center sm:p-5", plan.highlighted && "bg-brand-purple/5")}>
                          <Cell value={row.value(plan)} featured={plan.highlighted} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Reveal>
  );
}
