import Link from "next/link";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  purple: "from-violet-500/20 to-fuchsia-500/10 text-violet-300",
  blue: "from-sky-500/20 to-blue-500/10 text-sky-300",
  green: "from-emerald-500/20 to-teal-500/10 text-emerald-300",
  pink: "from-pink-500/20 to-rose-500/10 text-pink-300",
  amber: "from-amber-500/20 to-orange-500/10 text-amber-300",
  red: "from-red-500/20 to-rose-500/10 text-red-300",
} as const;
export type Tone = keyof typeof tones;

export function StatCard({ label, value, hint, icon: Icon, tone = "purple" }: { label: string; value: ReactNode; hint?: ReactNode; icon: LucideIcon; tone?: Tone }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/8 bg-white/[0.04] p-4 sm:p-5">
      <div className={cn("pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-linear-to-br blur-2xl", tones[tone])} aria-hidden="true" />
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-white/55">{label}</p>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br", tones[tone])}>
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl" data-stat={label}>
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-white/50">{hint}</p> : null}
    </div>
  );
}

export function Panel({ title, description, actions, children, className, id }: { title: string; description?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section aria-labelledby={id ?? title} className={cn("rounded-3xl border border-white/8 bg-white/[0.04] p-4 sm:p-6", className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={id ?? title} className="font-display text-lg font-bold text-white">
            {title}
          </h2>
          {description ? <p className="mt-0.5 text-sm text-white/55">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function PageTitle({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-white/60">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

const badgeTones = {
  neutral: "bg-white/8 text-white/75",
  green: "bg-emerald-400/15 text-emerald-300",
  red: "bg-red-400/15 text-red-300",
  amber: "bg-amber-400/15 text-amber-300",
  purple: "bg-violet-400/15 text-violet-300",
  blue: "bg-sky-400/15 text-sky-300",
} as const;
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: keyof typeof badgeTones }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[0.7rem] font-semibold", badgeTones[tone])}>{children}</span>;
}

export const statusTone = (status: string): keyof typeof badgeTones =>
  ({ active: "green", succeeded: "green", trialing: "blue", past_due: "amber", pending: "amber", canceled: "red", failed: "red", suspended: "red", refunded: "neutral" } as const)[status as "active"] ?? "neutral";

export const planTone = (tier: string): keyof typeof badgeTones => (tier === "pro" ? "purple" : tier === "premium" ? "blue" : "neutral");

/** Simple GET pagination that keeps the current filters. */
export function Pagination({ page, total, perPage, basePath, params }: { page: number; total: number; perPage: number; basePath: string; params: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries({ ...params, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `${basePath}?${q.toString()}`;
  };
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-2 text-sm text-white/60">
      <span>
        Page {page} of {pages} · {total} total
      </span>
      <span className="flex gap-1">
        {page > 1 ? (
          <Link href={href(page - 1)} aria-label="Previous page" className="flex size-10 items-center justify-center rounded-xl bg-white/5 hover:bg-white/10">
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
        {page < pages ? (
          <Link href={href(page + 1)} aria-label="Next page" className="flex size-10 items-center justify-center rounded-xl bg-white/5 hover:bg-white/10">
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
      </span>
    </nav>
  );
}

export const adminInput =
  "h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-violet-400/60 focus:ring-4 focus:ring-violet-500/15";
export const adminButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
export const adminPrimary = cn(adminButton, "bg-linear-to-r from-violet-500 to-fuchsia-500 text-white shadow-[0_8px_30px_-10px_rgba(168,85,247,0.7)] hover:brightness-110");
export const adminSecondary = cn(adminButton, "border border-white/12 bg-white/5 text-white hover:bg-white/10");
export const adminDanger = cn(adminButton, "bg-red-500/90 text-white hover:bg-red-500");

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-10 text-center text-sm text-white/50">
        {children}
      </td>
    </tr>
  );
}

export const th = "px-3 py-2.5 text-left text-[0.7rem] font-semibold uppercase tracking-wider text-white/45";
export const td = "px-3 py-3 text-sm text-white/85";
