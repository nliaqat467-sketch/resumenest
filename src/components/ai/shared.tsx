"use client";

import Link from "next/link";
import { Crown, KeyRound, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shown when the server has no AI key — honest, no fake output. */
export function AiSetupNotice() {
  return (
    <div role="note" className="flex items-start gap-3 rounded-3xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
      <KeyRound className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">AI writing isn&apos;t switched on yet</p>
        <p className="mt-0.5">The site owner needs to add an AI provider key on the server (AI_PROVIDER and AI_API_KEY). Until then, AI buttons explain this instead of pretending to work.</p>
      </div>
    </div>
  );
}

/** Shown instead of the AI button when the user's plan doesn't include this tool. */
export function PlanRequired({ needs, plan }: { needs: "premium" | "pro"; plan: string }) {
  const name = needs === "pro" ? "Pro" : "Premium";
  return (
    <div role="note" className="flex flex-col gap-3 rounded-3xl bg-linear-to-br from-amber-50 to-orange-50 p-4 text-sm text-amber-950 ring-1 ring-amber-200 sm:flex-row sm:items-center">
      <Crown className="size-6 shrink-0 text-amber-500" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">This AI tool is part of the {name} plan</p>
        <p className="mt-0.5 text-amber-900/80">
          You&apos;re on {plan === "premium" ? "Premium" : "the Free plan"}. Upgrade to use it — pay by card or in PKR, and turn off renewal anytime.
        </p>
      </div>
      <Link href={`/checkout?plan=${needs}`} className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-full bg-amber-500 px-4 font-semibold text-white hover:bg-amber-600">
        Get {name}
      </Link>
    </div>
  );
}

export function PlanChip({ plan }: { plan: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple/10 px-3 py-1.5 text-sm font-semibold text-brand-purple" data-testid="plan-chip">
      <Sparkles className="size-4" aria-hidden="true" />
      {plan === "pro" ? "Pro" : plan === "premium" ? "Premium" : "Free"} plan
    </span>
  );
}

export function FieldLabel({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {hint ? <span className="mt-0.5 block text-xs text-ink-soft">{hint}</span> : null}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

export const inputClass =
  "w-full rounded-2xl border border-ink/10 bg-white px-4 py-3 text-base text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-brand-purple/50 focus:ring-4 focus:ring-brand-purple/10";

export function NoCvs({ action }: { action: string }) {
  return (
    <div className="rounded-3xl bg-mist p-5 text-center text-sm text-ink-soft">
      You need a CV first to {action}.{" "}
      <Link href="/dashboard/resumes?new=1" className="font-semibold text-brand-purple underline">
        Create a CV
      </Link>
    </div>
  );
}

export const aiDisclaimer = "AI can make mistakes. Check every detail is true before you send anything.";
