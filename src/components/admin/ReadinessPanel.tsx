import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import { Panel } from "@/components/admin/ui";
import type { ReadinessCheck } from "@/lib/ops/readiness";

/** Launch readiness: what's configured on the server (yes/no only — no secret values). */
export function ReadinessPanel({ checks }: { checks: ReadinessCheck[] }) {
  const errors = checks.filter((c) => c.level === "error").length;
  const warnings = checks.filter((c) => c.level === "warn").length;
  return (
    <Panel
      title="Launch readiness"
      description={errors ? `${errors} required item${errors === 1 ? "" : "s"} missing before launch.` : warnings ? `Ready to run. ${warnings} optional or pending item${warnings === 1 ? "" : "s"}.` : "Everything is configured."}
      id="readiness"
    >
      <ul className="divide-y divide-white/5">
        {checks.map((c) => {
          const Icon = c.level === "ok" ? CircleCheck : c.level === "warn" ? TriangleAlert : CircleAlert;
          return (
            <li key={c.id} className="flex gap-3 py-2.5">
              <Icon className={c.level === "ok" ? "mt-0.5 size-4 shrink-0 text-emerald-400" : c.level === "warn" ? "mt-0.5 size-4 shrink-0 text-amber-300" : "mt-0.5 size-4 shrink-0 text-red-400"} aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white">
                  {c.label} <span className="sr-only">({c.level === "ok" ? "ready" : c.level === "warn" ? "warning" : "missing"})</span>
                </span>
                <span className="block break-words text-xs text-white/55">{c.hint}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
