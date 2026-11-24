"use client";

import { Check, Copy, CreditCard, FlaskConical, Globe2, Loader2, Lock, MessageCircle, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { startCheckoutAction } from "@/app/billing/actions";
import { chargeFor, formatMoney } from "@/config/pricing";
import { previewChange } from "@/lib/billing/preview";
import { cn } from "@/lib/utils";
import type { BillingSubscription, Gateway, PaymentsAvailability } from "@/types/billing";
import type { BillingInterval, PricingPlan } from "@/types/plans";

interface Props {
  plans: PricingPlan[];
  initialPlan: string;
  initialInterval: BillingInterval;
  initialGateway: Gateway;
  effectivePlan: PricingPlan | undefined;
  subscription: BillingSubscription | null;
  availability: PaymentsAvailability;
  /** Manual payment details (JazzCash etc.) from admin settings, or null when off. */
  manual?: ManualPayment | null;
  customerEmail?: string;
}

export interface ManualPayment {
  method: string;
  accountNumber: string;
  accountName: string;
  whatsapp: string;
  instructions: string;
}

/** Choose plan, billing period and payment method. The server decides the final price. */
export function CheckoutPanel({ plans, initialPlan, initialInterval, initialGateway, effectivePlan, subscription, availability, manual = null, customerEmail = "" }: Props) {
  const [planId, setPlanId] = useState(plans.some((p) => p.id === initialPlan) ? initialPlan : plans[0]?.id);
  const [interval, setBillingInterval] = useState<BillingInterval>(initialInterval);
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  const pkrAvailable = availability.safepay && plan.pricePkr[interval] > 0;
  const usdAvailable = availability.stripe && plan.price[interval] > 0;
  const preferred: Gateway = initialGateway === "safepay" ? (pkrAvailable ? "safepay" : "stripe") : usdAvailable ? "stripe" : "safepay";
  const [gatewayChoice, setGateway] = useState<Gateway>(preferred);
  const gateway: Gateway = gatewayChoice === "safepay" ? (pkrAvailable ? "safepay" : "stripe") : usdAvailable ? "stripe" : "safepay";
  const manualAvailable = Boolean(manual) && plan.pricePkr[interval] > 0;
  // With no online gateway switched on, manual payment is the default choice.
  const [manualChoice, setManualChoice] = useState(Boolean(manual) && !availability.stripe && !availability.safepay);
  const useManual = manualAvailable && manualChoice;
  const currency = useManual || gateway === "safepay" ? "PKR" : "USD";
  const amount = chargeFor(plan, interval, currency);
  const [copied, setCopied] = useState(false);
  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(manual?.accountNumber ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the number stays visible to copy by hand */
    }
  };
  const whatsappLink = manual?.whatsapp
    ? `https://wa.me/${manual.whatsapp}?text=${encodeURIComponent(
        `Assalam o Alaikum! I have paid ${formatMoney(chargeFor(plan, interval, "PKR"), "PKR")} by ${manual.method} for the ${plan.name} plan (${interval}).\nMy account email: ${customerEmail}\nPayment screenshot attached.`,
      )}`
    : null;
  const preview = useMemo(() => previewChange({ sub: subscription, effectivePlan, target: plan, interval, gateway }), [subscription, effectivePlan, plan, interval, gateway]);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const canPay = (gateway === "safepay" ? pkrAvailable : usdAvailable) && preview.kind !== "blocked";
  const delayedCharge = gateway === "stripe" && (preview.kind === "downgrade" || preview.kind === "renewal") && preview.startsAt && Date.parse(preview.startsAt) > Date.now() + 48 * 3600_000;

  const pay = () => {
    setError(null);
    start(async () => {
      const result = await startCheckoutAction({ plan: plan.id, interval, provider: gateway });
      if (result.ok && result.url) window.location.assign(result.url);
      else setError(result.message ?? "The payment couldn't be started.");
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        {availability.mode === "test" && (availability.stripe || availability.safepay) ? (
          <p role="note" className="flex items-start gap-2 rounded-2xl bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-sky-200">
            <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Test mode: payments go to the gateways&apos; sandbox. Use their test cards — no real money moves.
          </p>
        ) : null}

        <section aria-labelledby="choose-plan">
          <h2 id="choose-plan" className="font-display text-lg font-bold text-ink">1. Choose a plan</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {plans.map((p) => (
              <label key={p.id} className={cn("relative flex cursor-pointer flex-col rounded-3xl bg-white p-4 ring-1 transition", p.id === plan.id ? "ring-2 ring-brand-purple shadow-card" : "ring-ink/10 hover:ring-ink/25")}>
                <input type="radio" name="plan" value={p.id} checked={p.id === plan.id} onChange={() => setPlanId(p.id)} className="sr-only" />
                <span className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-bold text-ink">{p.name}</span>
                  {p.id === effectivePlan?.id ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Current plan</span> : p.badge ? <span className="rounded-full bg-brand-purple/10 px-2 py-0.5 text-xs font-semibold text-brand-purple">{p.badge}</span> : null}
                </span>
                <span className="mt-1 text-sm text-ink-soft">{p.tagline}</span>
                <span className="mt-2 text-sm font-semibold text-ink">
                  {formatMoney(p.price[interval], "USD")}/month
                  {p.pricePkr[interval] > 0 ? <span className="font-normal text-ink-soft"> · {formatMoney(p.pricePkr[interval], "PKR")}/month</span> : null}
                </span>
                <ul className="mt-2 space-y-1 text-xs text-ink-soft">
                  {p.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex gap-1.5">
                      <Check className="mt-0.5 size-3 shrink-0 text-brand-purple" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
              </label>
            ))}
          </div>
        </section>

        <section aria-labelledby="choose-period">
          <h2 id="choose-period" className="font-display text-lg font-bold text-ink">2. Billing period</h2>
          <div role="radiogroup" aria-labelledby="choose-period" className="mt-3 grid grid-cols-2 gap-3">
            {(["monthly", "yearly"] as const).map((i) => {
              const save = plan.price.monthly > 0 ? Math.round((1 - plan.price.yearly / plan.price.monthly) * 100) : 0;
              return (
                <button key={i} type="button" role="radio" aria-checked={interval === i} onClick={() => setBillingInterval(i)} className={cn("min-h-14 rounded-2xl bg-white px-4 text-left ring-1", interval === i ? "ring-2 ring-brand-purple" : "ring-ink/10")}>
                  <span className="block text-sm font-semibold text-ink">{i === "monthly" ? "Monthly" : "Yearly"}</span>
                  <span className="block text-xs text-ink-soft">{i === "monthly" ? "Pay each month" : save > 0 ? `Save ${save}%` : "Pay once a year"}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="choose-method">
          <h2 id="choose-method" className="font-display text-lg font-bold text-ink">3. Payment method</h2>
          <div role="radiogroup" aria-labelledby="choose-method" className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              { key: "safepay" as const, title: "Pay in Pakistani rupees", sub: "Safepay · local debit/credit cards, bank account and wallets", icon: Wallet, ok: pkrAvailable, price: plan.pricePkr[interval] > 0 ? formatMoney(chargeFor(plan, interval, "PKR"), "PKR") : null },
              { key: "stripe" as const, title: "Pay by card in US dollars", sub: "Stripe · Visa, Mastercard, Amex and more, worldwide", icon: Globe2, ok: usdAvailable, price: formatMoney(chargeFor(plan, interval, "USD"), "USD") },
            ].map((m) => (
              <button
                key={m.key}
                type="button"
                role="radio"
                aria-checked={!useManual && gateway === m.key}
                aria-disabled={!m.ok}
                onClick={() => {
                  if (!m.ok) return;
                  setGateway(m.key);
                  setManualChoice(false);
                }}
                className={cn("flex min-h-16 items-start gap-3 rounded-2xl bg-white p-4 text-left ring-1", !useManual && gateway === m.key && m.ok ? "ring-2 ring-brand-purple" : "ring-ink/10", !m.ok && "cursor-not-allowed opacity-55")}
              >
                <m.icon className="mt-0.5 size-5 shrink-0 text-brand-purple" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-ink">{m.title}</span>
                  <span className="block text-xs text-ink-soft">{m.sub}</span>
                  <span className="mt-1 block text-xs font-semibold text-ink">{m.ok ? m.price : m.price === null ? "Not offered for this plan" : "Not available yet"}</span>
                </span>
              </button>
            ))}
            {manual ? (
              <button
                type="button"
                role="radio"
                aria-checked={useManual}
                aria-disabled={!manualAvailable}
                onClick={() => manualAvailable && setManualChoice(true)}
                className={cn("flex min-h-16 items-start gap-3 rounded-2xl bg-white p-4 text-left ring-1 sm:col-span-2", useManual ? "ring-2 ring-brand-purple" : "ring-ink/10", !manualAvailable && "cursor-not-allowed opacity-55")}
              >
                <Smartphone className="mt-0.5 size-5 shrink-0 text-brand-purple" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-ink">Pay by {manual.method}</span>
                  <span className="block text-xs text-ink-soft">Send the amount to our {manual.method} account, then send the screenshot on WhatsApp</span>
                  <span className="mt-1 block text-xs font-semibold text-ink">{manualAvailable ? formatMoney(chargeFor(plan, interval, "PKR"), "PKR") : "Not offered for this plan"}</span>
                </span>
              </button>
            ) : null}
          </div>
        </section>
      </div>

      <aside className="h-fit rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/8 lg:sticky lg:top-6" aria-labelledby="summary">
        <h2 id="summary" className="font-display text-lg font-bold text-ink">Summary</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-ink-soft">Plan</dt>
            <dd className="font-semibold text-ink">{plan.name} · {interval === "yearly" ? "Yearly" : "Monthly"}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-soft">Payment</dt>
            <dd className="font-semibold text-ink">{useManual ? `${manual?.method} (PKR)` : gateway === "safepay" ? "Safepay (PKR)" : "Stripe (USD)"}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-ink/8 pt-2 text-base">
            <dt className="font-semibold text-ink">{useManual ? "Amount to send" : delayedCharge ? "Charged on start date" : "Total today"}</dt>
            <dd className="font-display font-bold text-ink">{formatMoney(amount, currency)}</dd>
          </div>
        </dl>
        {useManual && manual ? (
          <div className="mt-3 space-y-3">
            <ol className="space-y-3 rounded-2xl bg-mist/70 p-3 text-sm text-ink">
              <li>
                <span className="font-semibold">1. Send {formatMoney(amount, "PKR")}</span> by {manual.method} to:
                <span className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-white p-3 ring-1 ring-ink/10">
                  <span>
                    <span className="block font-display text-lg font-bold tracking-wide">{manual.accountNumber}</span>
                    {manual.accountName ? <span className="block text-xs text-ink-soft">{manual.accountName}</span> : null}
                  </span>
                  <button type="button" onClick={copyNumber} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-brand-purple ring-1 ring-brand-purple/30">
                    <Copy className="size-3.5" aria-hidden="true" />
                    {copied ? "Copied" : "Copy"}
                  </button>
                </span>
              </li>
              <li>
                <span className="font-semibold">2. Take a screenshot</span> of the payment.
              </li>
              <li>
                <span className="font-semibold">3. Send it on WhatsApp</span> with your account email ({customerEmail || "the email you signed up with"}).
              </li>
            </ol>
            {manual.instructions ? <p className="rounded-2xl bg-sky-50 p-3 text-xs text-sky-900 ring-1 ring-sky-200">{manual.instructions}</p> : null}
            {whatsappLink ? (
              <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 font-semibold text-white shadow-card">
                <MessageCircle className="size-4" aria-hidden="true" />
                Send screenshot on WhatsApp
              </a>
            ) : null}
            <p className="text-xs text-ink-soft">Your plan is switched on after we check the payment. You&apos;ll see it in Billing.</p>
          </div>
        ) : (
          <>
          <p className="mt-3 rounded-2xl bg-mist/70 p-3 text-xs leading-relaxed text-ink-soft" aria-live="polite">{preview.message}</p>
          {!availability.stripe && !availability.safepay ? (
            <p role="note" className="mt-3 rounded-2xl bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200">
              {manual ? `Card payments aren't switched on yet. Choose “Pay by ${manual.method}” above.` : "Online payments aren't switched on yet. Nothing can be charged at the moment — please check back soon."}
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="mt-3 rounded-2xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
              {error}
            </p>
          ) : null}
          <button type="button" onClick={pay} disabled={!canPay || pending} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-gradient px-5 font-semibold text-white shadow-glow disabled:cursor-not-allowed disabled:opacity-50">
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Lock className="size-4" aria-hidden="true" />}
            {pending ? "Opening secure payment…" : delayedCharge ? "Confirm with card" : `Pay ${formatMoney(amount, currency)} securely`}
          </button>
          <ul className="mt-4 space-y-1.5 text-xs text-ink-soft">
            <li className="flex gap-2">
              <ShieldCheck className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
              You pay on {gateway === "safepay" ? "Safepay's" : "Stripe's"} secure page. We never see or store your card details.
            </li>
            <li className="flex gap-2">
              <CreditCard className="size-4 shrink-0 text-brand-purple" aria-hidden="true" />
              Your plan changes only after the payment is confirmed. You get an invoice for every payment.
            </li>
          </ul>
          </>
        )}
      </aside>
    </div>
  );
}
