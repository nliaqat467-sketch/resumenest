"use client";

import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, CalendarClock, CreditCard, Download, FileText, Loader2, Receipt, Sparkles } from "lucide-react";
import { useState, useTransition } from "react";
import { cardPortalAction, setRenewalAction } from "@/app/billing/actions";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { toast } from "@/components/ui/Toaster";
import { formatMoney, planById } from "@/config/pricing";
import { fmtDate } from "@/lib/billing/preview";
import { cn } from "@/lib/utils";
import type { BillingOverview as Billing } from "@/types/billing";

const statusText: Record<string, { label: string; tone: string }> = {
  active: { label: "Active", tone: "bg-emerald-50 text-emerald-700" },
  trialing: { label: "Active", tone: "bg-emerald-50 text-emerald-700" },
  past_due: { label: "Payment failed", tone: "bg-red-50 text-red-700" },
  canceled: { label: "Ended", tone: "bg-mist text-ink-soft" },
  expired: { label: "Expired", tone: "bg-mist text-ink-soft" },
};
const gatewayName = (p: string) => (p === "stripe" ? "Card (Stripe)" : p === "safepay" ? "Safepay" : p === "manual" ? "Set by support" : "—");

export function BillingOverview({ billing, now }: { billing: Billing; now: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const sub = billing.subscription;
  const plan = planById(billing.effectivePlan);
  const paid = plan?.tier !== "free";
  const end = sub?.current_period_end ? Date.parse(sub.current_period_end) : 0;
  const daysLeft = end ? Math.ceil((end - now) / 864e5) : null;
  const gateway = sub?.provider ?? "";
  const scheduled = sub?.scheduled_plan ? planById(sub.scheduled_plan) : undefined;
  const autoRenews = gateway === "stripe" && !sub?.cancel_at_period_end;
  const status = paid ? statusText[sub?.status ?? "active"] ?? statusText.active : statusText.active;
  const usage = billing.usage;
  const limits = plan?.limits ?? { resumes: 1, pdfPerMonth: 3 };

  const run = (task: () => Promise<{ ok: boolean; url?: string; message?: string }>) =>
    start(async () => {
      const r = await task();
      if (r.ok && r.url) return window.location.assign(r.url);
      if (r.ok) {
        toast.success(r.message ?? "Done.");
        router.refresh();
      } else toast.error(r.message ?? "Something went wrong.");
    });

  return (
    <div className="space-y-6">
      {sub?.status === "past_due" && paid ? (
        <p role="alert" className="flex gap-3 rounded-3xl bg-red-50 p-4 text-sm text-red-900 ring-1 ring-red-200">
          <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
          <span>
            Your last renewal payment failed{sub.payment_failure_message ? ` (${sub.payment_failure_message.replace(/\.+$/, "")})` : ""}. Your plan stays on for {billing.graceDays} days while we retry. Please update your card.
          </span>
        </p>
      ) : null}
      {paid && gateway === "safepay" && !scheduled && daysLeft !== null && daysLeft <= billing.reminderDays && daysLeft >= 0 ? (
        <p role="note" className="flex flex-col gap-3 rounded-3xl bg-amber-50 p-4 text-sm text-amber-950 ring-1 ring-amber-200 sm:flex-row sm:items-center">
          <CalendarClock className="size-5 shrink-0" aria-hidden="true" />
          <span className="flex-1">
            Your {plan?.name} plan ends in {daysLeft} day{daysLeft === 1 ? "" : "s"} ({fmtDate(sub?.current_period_end)}). Renew now to keep your premium features.
          </span>
          <Button href={`/checkout?plan=${plan?.id}&interval=${sub?.billing_interval}&pay=safepay`} size="sm">
            Renew
          </Button>
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/8 sm:p-6" aria-labelledby="current-plan">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Current plan</p>
              <h2 id="current-plan" className="mt-1 font-display text-3xl font-extrabold text-ink">{plan?.name ?? "Free"}</h2>
            </div>
            <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", status.tone)}>{paid ? status.label : "Free forever"}</span>
          </div>
          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            {paid ? (
              <>
                <div className="rounded-2xl bg-mist/60 p-3">
                  <dt className="text-xs text-ink-soft">Billing</dt>
                  <dd className="font-semibold text-ink">
                    {sub?.billing_interval === "yearly" ? "Yearly" : "Monthly"} · {gatewayName(gateway)}
                  </dd>
                </div>
                <div className="rounded-2xl bg-mist/60 p-3">
                  <dt className="text-xs text-ink-soft">{autoRenews ? "Renews on" : end ? "Active until" : "Valid"}</dt>
                  <dd className="font-semibold text-ink">{end ? fmtDate(sub?.current_period_end) : "No end date"}</dd>
                </div>
              </>
            ) : (
              <div className="rounded-2xl bg-mist/60 p-3 sm:col-span-2">
                <dt className="text-xs text-ink-soft">Includes</dt>
                <dd className="font-semibold text-ink">Free templates, {limits.resumes ?? "unlimited"} CV, {limits.pdfPerMonth ?? "unlimited"} PDF downloads a month</dd>
              </div>
            )}
          </dl>
          {scheduled ? (
            <p className="mt-4 rounded-2xl bg-brand-purple/8 p-3 text-sm text-ink">
              Changing to <strong>{scheduled.name}</strong> ({sub?.scheduled_interval}) on {fmtDate(sub?.current_period_end)}.
            </p>
          ) : paid && sub?.cancel_at_period_end && gateway === "stripe" ? (
            <p className="mt-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">Renewal is off. Your plan ends on {fmtDate(sub?.current_period_end)} and you won&apos;t be charged again.</p>
          ) : paid && gateway === "safepay" ? (
            <p className="mt-4 rounded-2xl bg-mist/60 p-3 text-xs text-ink-soft">Safepay plans are paid in advance and never charged automatically. Renew before the end date to continue.</p>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2">
            {plan?.tier !== "pro" ? (
              <Button href={`/checkout?plan=${plan?.tier === "free" ? "premium" : "pro"}`}>
                <Sparkles className="size-4" aria-hidden="true" />
                {plan?.tier === "free" ? "Upgrade" : "Upgrade to Pro"}
              </Button>
            ) : null}
            {paid && (gateway === "stripe" || gateway === "safepay") ? (
              <Button href="/checkout" variant="secondary">
                Change Plan
              </Button>
            ) : null}
            {paid && gateway === "stripe" && !scheduled ? (
              sub?.cancel_at_period_end ? (
                <Button type="button" variant="secondary" disabled={pending} onClick={() => run(() => setRenewalAction(false))}>
                  Turn Renewal Back On
                </Button>
              ) : (
                <Button type="button" variant="ghost" disabled={pending} onClick={() => setConfirmCancel(true)}>
                  Cancel Renewal
                </Button>
              )
            ) : null}
            {gateway === "stripe" ? (
              <Button type="button" variant="ghost" disabled={pending} onClick={() => run(cardPortalAction)}>
                {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <CreditCard className="size-4" aria-hidden="true" />}
                Update Card
              </Button>
            ) : null}
          </div>
        </section>

        <section className="rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/8 sm:p-6" aria-labelledby="usage">
          <h2 id="usage" className="font-display text-lg font-bold text-ink">Usage</h2>
          <ul className="mt-4 space-y-4">
            {[
              { label: "CVs saved", used: usage.resumes, max: limits.resumes },
              { label: "PDF downloads this month", used: usage.pdf_downloads_month, max: limits.pdfPerMonth },
              { label: "AI tools used this month", used: usage.ai_requests_month, max: null },
              { label: "Cover letters saved", used: usage.cover_letters, max: null },
            ].map((u) => (
              <li key={u.label}>
                <div className="flex justify-between text-sm">
                  <span className="text-ink-soft">{u.label}</span>
                  <span className="font-semibold text-ink">
                    {u.used}
                    {u.max !== null ? ` of ${u.max}` : ""}
                  </span>
                </div>
                {u.max !== null ? (
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-mist" aria-hidden="true">
                    <div className={cn("h-full rounded-full", u.used >= u.max ? "bg-amber-500" : "bg-brand-gradient")} style={{ width: `${Math.min(100, (u.used / Math.max(1, u.max)) * 100)}%` }} />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
          {plan?.tier === "free" ? (
            <Button href="/checkout?plan=premium" variant="secondary" size="sm" className="mt-5">
              Get unlimited
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          ) : null}
        </section>
      </div>

      <section className="rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/8 sm:p-6" aria-labelledby="history">
        <h2 id="history" className="flex items-center gap-2 font-display text-lg font-bold text-ink">
          <Receipt className="size-5 text-brand-purple" aria-hidden="true" />
          Payment history
        </h2>
        {billing.payments.length ? (
          <ul className="mt-4 divide-y divide-ink/8">
            {billing.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">
                    {formatMoney(p.amount, p.currency)} · {planById(p.plan)?.name ?? p.plan ?? "Plan"} {p.billing_interval ? `(${p.billing_interval})` : ""}
                  </p>
                  <p className="text-xs text-ink-soft">
                    {fmtDate(p.created_at)} · {gatewayName(p.provider)}
                    {p.failure_reason ? ` · ${p.failure_reason}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", p.status === "succeeded" ? "bg-emerald-50 text-emerald-700" : p.status === "failed" ? "bg-red-50 text-red-700" : "bg-mist text-ink-soft")}>
                    {p.status === "succeeded" ? "Paid" : p.status === "failed" ? "Failed" : p.status}
                  </span>
                  {p.invoice_number ? (
                    <Button href={`/invoices/${p.invoice_number}`} variant="ghost" size="sm" aria-label={`Invoice ${p.invoice_number}`}>
                      <FileText className="size-4" aria-hidden="true" />
                      Invoice
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl bg-mist/60 p-4 text-sm text-ink-soft">
            <Download className="mr-1 inline size-4" aria-hidden="true" />
            No payments yet. Invoices for your payments will appear here.
          </p>
        )}
      </section>

      <ConfirmDialog
        open={confirmCancel}
        title="Turn off renewal?"
        description={`You keep ${plan?.name} until ${fmtDate(sub?.current_period_end)}. After that your account moves to the Free plan and your card isn't charged again. Your CVs stay saved.`}
        confirmLabel="Turn Off Renewal"
        tone="danger"
        onConfirm={() => {
          setConfirmCancel(false);
          run(() => setRenewalAction(true));
        }}
        onClose={() => setConfirmCancel(false)}
      />
    </div>
  );
}
