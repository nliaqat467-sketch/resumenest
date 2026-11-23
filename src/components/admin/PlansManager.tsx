"use client";

import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, X } from "lucide-react";
import { useState, useTransition } from "react";
import { savePlanAction } from "@/app/admin/actions";
import { fmtMoney } from "@/components/admin/format";
import { Badge, adminInput, adminPrimary, adminSecondary, planTone } from "@/components/admin/ui";
import { toast } from "@/components/ui/Toaster";
import type { AdminPlanRow } from "@/types/admin";

const blank: AdminPlanRow = {
  id: "",
  name: "",
  tagline: "",
  tier: "premium",
  price_monthly: 0,
  price_yearly: 0,
  currency: "USD",
  features: [],
  resume_limit: null,
  pdf_monthly_limit: null,
  price_pkr_monthly: 0,
  price_pkr_yearly: 0,
  is_public: true,
  is_active: true,
  highlighted: false,
  badge: "",
  sort_order: 10,
};
const BASE = ["free", "premium", "pro"];
const limitText = (v: number | null) => (v === null ? "Unlimited" : String(v));

/** Plans & pricing. Super admins edit; everyone else sees them read-only. Every save is audited (before/after). */
export function PlansManager({ plans, canEdit }: { plans: AdminPlanRow[]; canEdit: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState<AdminPlanRow | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [featuresText, setFeaturesText] = useState("");
  const [pending, start] = useTransition();

  const open = (plan: AdminPlanRow, fresh = false) => {
    setEditing({ ...plan });
    setIsNew(fresh);
    setFeaturesText(plan.features.join("\n"));
  };
  const set = <K extends keyof AdminPlanRow>(key: K, value: AdminPlanRow[K]) => setEditing((p) => (p ? { ...p, [key]: value } : p));
  const numOrNull = (v: string) => (v.trim() === "" ? null : Number(v));

  const save = () =>
    editing &&
    start(async () => {
      const result = await savePlanAction({ ...editing, features: featuresText.split("\n") });
      if (result.ok) {
        toast.success(result.message ?? "Saved.");
        setEditing(null);
        router.refresh();
      } else toast.error(result.message ?? "Couldn't save.");
    });

  return (
    <div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.id} className="flex flex-col rounded-2xl border border-white/8 bg-white/[0.03] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-white">{plan.name}</h3>
                <p className="text-xs text-white/50">
                  id: {plan.id} · tier: {plan.tier}
                </p>
              </div>
              <div className="flex flex-wrap justify-end gap-1">
                <Badge tone={planTone(plan.tier)}>{plan.tier}</Badge>
                {!plan.is_active ? <Badge tone="red">inactive</Badge> : !plan.is_public ? <Badge>private</Badge> : null}
              </div>
            </div>
            <p className="mt-3 font-display text-2xl font-bold text-white">
              {fmtMoney(plan.price_monthly, plan.currency)}
              <span className="text-sm font-normal text-white/50">/month</span>
            </p>
            <p className="text-xs text-white/50">{fmtMoney(plan.price_yearly, plan.currency)}/month billed yearly</p>
            {plan.tier !== "free" ? (
              <p className="text-xs text-white/50">
                {Number(plan.price_pkr_monthly) > 0 ? `PKR ${Number(plan.price_pkr_monthly).toLocaleString()} / ${Number(plan.price_pkr_yearly).toLocaleString()} (Safepay)` : "Not sold in PKR"}
              </p>
            ) : null}
            <dl className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
              {[
                ["CVs", limitText(plan.resume_limit)],
                ["PDFs/mo", limitText(plan.pdf_monthly_limit)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-white/[0.04] p-2">
                  <dt className="text-white/45">{k}</dt>
                  <dd className="font-semibold text-white">{v}</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-3 flex-1 list-disc space-y-0.5 pl-5 text-xs text-white/65">
              {plan.features.slice(0, 5).map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            {canEdit ? (
              <button type="button" onClick={() => open(plan)} className={`${adminSecondary} mt-4`} aria-label={`Edit ${plan.name} plan`}>
                <Pencil className="size-4" aria-hidden="true" />
                Edit
              </button>
            ) : null}
          </article>
        ))}
        {canEdit ? (
          <button type="button" onClick={() => open(blank, true)} className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/12 text-sm font-semibold text-white/60 hover:border-violet-400/50 hover:text-white">
            <Plus className="size-6" aria-hidden="true" />
            Create a plan
          </button>
        ) : null}
      </div>
      {!canEdit ? <p className="mt-3 text-xs text-white/45">Only super admins can change plans and prices.</p> : null}

      {editing ? (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={isNew ? "Create plan" : `Edit ${editing.name}`}>
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Close" onClick={() => setEditing(null)} />
          <div className="relative flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-white/10 bg-[#0f0a24] p-5 text-white">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">{isNew ? "Create a plan" : `Edit ${editing.name}`}</h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="flex size-10 items-center justify-center rounded-xl hover:bg-white/5">
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">ID (lowercase, used in links)</span>
                <input value={editing.id} disabled={!isNew} onChange={(e) => set("id", e.target.value.toLowerCase())} placeholder="e.g. student" className={adminInput} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">Name</span>
                <input value={editing.name} onChange={(e) => set("name", e.target.value)} maxLength={40} className={adminInput} />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs text-white/55">Tagline</span>
                <input value={editing.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={120} className={adminInput} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">Unlocks (tier)</span>
                <select value={editing.tier} disabled={!isNew && BASE.includes(editing.id)} onChange={(e) => set("tier", e.target.value as AdminPlanRow["tier"])} className={adminInput}>
                  <option value="free">Free features</option>
                  <option value="premium">Premium features</option>
                  <option value="pro">Pro features</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">Currency</span>
                <input value={editing.currency} onChange={(e) => set("currency", e.target.value.toUpperCase().slice(0, 3))} className={adminInput} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">USD price per month (Stripe)</span>
                <input type="number" min={0} step="0.01" value={editing.price_monthly} disabled={editing.id === "free"} onChange={(e) => set("price_monthly", Number(e.target.value))} className={adminInput} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">USD per month, billed yearly</span>
                <input type="number" min={0} step="0.01" value={editing.price_yearly} disabled={editing.id === "free"} onChange={(e) => set("price_yearly", Number(e.target.value))} className={adminInput} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">CVs (empty = unlimited)</span>
                <input type="number" min={0} value={editing.resume_limit ?? ""} onChange={(e) => set("resume_limit", numOrNull(e.target.value))} className={adminInput} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">PDF downloads / month (empty = unlimited)</span>
                <input type="number" min={0} value={editing.pdf_monthly_limit ?? ""} onChange={(e) => set("pdf_monthly_limit", numOrNull(e.target.value))} className={adminInput} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">PKR price per month (Safepay, 0 = not sold in PKR)</span>
                <input type="number" min={0} step="1" value={editing.price_pkr_monthly} disabled={editing.id === "free"} onChange={(e) => set("price_pkr_monthly", Number(e.target.value))} className={adminInput} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">PKR per month, billed yearly</span>
                <input type="number" min={0} step="1" value={editing.price_pkr_yearly} disabled={editing.id === "free"} onChange={(e) => set("price_pkr_yearly", Number(e.target.value))} className={adminInput} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">Order on pricing page</span>
                <input type="number" value={editing.sort_order} onChange={(e) => set("sort_order", Number(e.target.value))} className={adminInput} />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs text-white/55">Features (one per line, shown on the pricing page)</span>
                <textarea value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} rows={6} className={`${adminInput} h-auto py-2`} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">Badge (optional)</span>
                <input value={editing.badge} onChange={(e) => set("badge", e.target.value)} maxLength={30} placeholder="Most Popular" className={adminInput} />
              </label>
              <div className="space-y-2 pt-5">
                {[
                  ["is_public", "Show on pricing page"],
                  ["highlighted", "Highlight this plan"],
                  ["is_active", "Active (can be used)"],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-sm text-white/80">
                    <input
                      type="checkbox"
                      checked={Boolean(editing[key as keyof AdminPlanRow])}
                      disabled={key === "is_active" && BASE.includes(editing.id) && !isNew}
                      onChange={(e) => set(key as "is_public", e.target.checked)}
                      className="size-4 accent-violet-500"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
            <p className="mt-4 rounded-xl bg-white/[0.04] p-3 text-xs text-white/55">
              Changes apply to the pricing page and to every user on this plan within a few seconds. Limits are enforced by the database. Prices are what users will be charged once payments are connected.
            </p>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={save} disabled={pending} className={adminPrimary}>
                {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                {isNew ? "Create Plan" : "Save Changes"}
              </button>
              <button type="button" onClick={() => setEditing(null)} className={adminSecondary}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
