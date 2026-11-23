"use client";

import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";

type State = "paid" | "pending" | "failed" | "canceled" | "scheduled";

/** Shows the server-verified result. While the gateway is still confirming, re-checks every few seconds. */
export function ReturnStatus({ state, invoiceNumber, message }: { state: State; invoiceNumber?: string; message?: string }) {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (state !== "pending" || tries >= 12) return;
    const timer = window.setTimeout(() => {
      setTries((t) => t + 1);
      router.refresh();
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [state, tries, router]);

  const view = {
    paid: { icon: CheckCircle2, tone: "text-emerald-600 bg-emerald-50", title: "Payment confirmed", text: "Thank you! Your plan is active now." },
    scheduled: { icon: Clock, tone: "text-brand-purple bg-brand-purple/10", title: "All set", text: "Your new plan is scheduled. Your card will be charged when it starts." },
    pending: { icon: Loader2, tone: "text-sky-600 bg-sky-50", title: "Confirming your payment…", text: tries >= 12 ? "This is taking longer than usual. If you paid, your plan will update automatically within a few minutes — you can safely leave this page." : "We're checking with the payment provider. This usually takes a few seconds." },
    failed: { icon: XCircle, tone: "text-red-600 bg-red-50", title: "Payment not completed", text: message ?? "The payment didn't go through. You haven't been charged for a plan change." },
    canceled: { icon: XCircle, tone: "text-ink-soft bg-mist", title: "Payment cancelled", text: "No payment was taken. You can try again anytime." },
  }[state];

  return (
    <div className="mx-auto max-w-md rounded-4xl bg-white p-6 text-center shadow-card ring-1 ring-ink/8 sm:p-8" role="status" aria-live="polite">
      <span className={`mx-auto flex size-14 items-center justify-center rounded-full ${view.tone}`}>
        <view.icon className={`size-7 ${state === "pending" ? "animate-spin" : ""}`} aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-2xl font-bold text-ink">{view.title}</h1>
      <p className="mt-2 text-sm text-ink-soft">{view.text}</p>
      {invoiceNumber ? <p className="mt-2 text-sm text-ink">Invoice {invoiceNumber}</p> : null}
      <div className="mt-6 grid gap-2">
        {state === "paid" || state === "scheduled" ? <Button href="/dashboard">Go to Dashboard</Button> : null}
        {invoiceNumber ? (
          <Button href={`/invoices/${invoiceNumber}`} variant="secondary">
            View Invoice
          </Button>
        ) : null}
        {state === "failed" || state === "canceled" ? <Button href="/checkout">Try Again</Button> : null}
        <Button href="/dashboard/billing" variant="ghost">
          Billing & Payments
        </Button>
      </div>
    </div>
  );
}
