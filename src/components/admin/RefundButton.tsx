"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { markRefundedAction } from "@/app/admin/actions";
import { toast } from "@/components/ui/Toaster";

/** Record a refund that was made in the Stripe / Safepay dashboard. */
export function RefundButton({ paymentId, label }: { paymentId: string; label: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [endPlan, setEndPlan] = useState(true);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/10">
        Mark refunded
      </button>
    );
  return (
    <div className="mt-2 w-56 space-y-2 rounded-xl bg-white/5 p-2 text-xs text-white/80" role="group" aria-label={`Refund ${label}`}>
      <p>First refund the money in the Stripe or Safepay dashboard, then record it here.</p>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={endPlan} onChange={(e) => setEndPlan(e.target.checked)} className="size-4 accent-violet-500" />
        End the plan now (move to Free)
      </label>
      <label className="block">
        <span className="sr-only">Note</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Note (optional)" className="h-9 w-full rounded-lg bg-white/10 px-2 text-white" />
      </label>
      <div className="flex gap-1">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await markRefundedAction(paymentId, endPlan, note);
              if (r.ok) {
                toast.success(r.message ?? "Done.");
                setOpen(false);
                router.refresh();
              } else toast.error(r.message ?? "Couldn't save.");
            })
          }
          className="min-h-9 rounded-lg bg-amber-500 px-3 font-semibold text-black"
        >
          Confirm refund
        </button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-9 rounded-lg px-3">
          Cancel
        </button>
      </div>
    </div>
  );
}
