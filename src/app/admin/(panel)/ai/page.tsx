import Link from "next/link";
import { AlertTriangle, Bot, CircleDollarSign, Cpu, Download, XCircle } from "lucide-react";
import { RangePicker } from "@/components/admin/RangePicker";
import { AreaChart, BarList } from "@/components/admin/charts";
import { fmtMoney, fmtNumber } from "@/components/admin/format";
import { Badge, EmptyRow, PageTitle, Panel, StatCard, adminSecondary, td, th } from "@/components/admin/ui";
import { aiFeaturePlan } from "@/config/pricing";
import { isAiConfigured, aiConfig } from "@/lib/ai/config";
import { requireAdmin } from "@/lib/admin/auth";
import { getAiReport, getPlans, getSeries, getSettings } from "@/lib/admin/data";

export const metadata = { title: "AI Usage" };

const featureNames: Record<string, string> = {
  summary: "Summary writer",
  experience: "Achievements writer",
  skills: "Skill suggestions",
  improve: "Improve text",
  cover_letter: "Cover letters",
  ats_review: "ATS recruiter review",
  resume_draft: "AI Resume Generator",
};

type Search = Promise<{ days?: string }>;

export default async function AdminAiPage({ searchParams }: { searchParams: Search }) {
  await requireAdmin("support");
  const days = [7, 30, 90, 365].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 30;
  const [report, series, plans, settings] = await Promise.all([getAiReport(days), getSeries("ai", days), getPlans(), getSettings()]);
  const config = aiConfig();
  const tokens = report.input_tokens + report.output_tokens;

  return (
    <>
      <PageTitle
        title="AI Usage"
        description="Every AI request is logged with its tokens, so you can see usage, cost and unusual activity."
        actions={
          <>
            <RangePicker basePath="/admin/ai" days={days} />
            <a href={`/admin/export?report=ai&days=${days}`} className={adminSecondary}>
              <Download className="size-4" aria-hidden="true" />
              CSV
            </a>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        <Badge tone={isAiConfigured() ? "green" : "amber"}>{isAiConfigured() ? `Provider: ${config.provider}` : "No AI key on the server"}</Badge>
        <Badge tone={settings?.ai_enabled ? "green" : "red"}>{settings?.ai_enabled ? "AI switched on" : "AI switched off"}</Badge>
        <Badge>Model: {settings?.ai_model_override || config.model || "—"}</Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="AI requests" value={fmtNumber(report.requests)} hint={`Last ${days} days`} icon={Bot} tone="purple" />
        <StatCard label="Failed (not counted)" value={fmtNumber(report.failed)} hint="Errors or bad answers" icon={XCircle} tone="red" />
        <StatCard label="Tokens" value={fmtNumber(tokens)} hint={`${fmtNumber(report.input_tokens)} in · ${fmtNumber(report.output_tokens)} out`} icon={Cpu} tone="blue" />
        <StatCard
          label="Estimated cost"
          value={report.cost_rates_set ? fmtMoney(report.estimated_cost) : "Not set"}
          hint={report.cost_rates_set ? "From your token prices in Settings" : "Add your provider's token prices in Settings"}
          icon={CircleDollarSign}
          tone="green"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Requests per day" className="xl:col-span-2" id="ai-daily">
          <AreaChart data={series} label="AI requests" color="#a855f7" />
        </Panel>
        <Panel title="By tool" id="ai-features">
          <BarList items={report.by_feature.map((f) => ({ label: featureNames[f.feature] ?? f.feature, value: Number(f.requests), hint: Number(f.failed) ? `${f.failed} failed` : undefined }))} />
        </Panel>

        <Panel
          title="Unusual usage"
          description={`Accounts with ${report.alert_threshold}+ AI requests in the last 24 hours (change the level in Settings).`}
          className="xl:col-span-2"
          id="ai-unusual"
        >
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[30rem]">
              <thead className="border-b border-white/8">
                <tr>
                  <th className={th}>User</th>
                  <th className={th}>Plan</th>
                  <th className={th}>Requests (24h)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {report.unusual.length ? (
                  report.unusual.map((u) => (
                    <tr key={u.user_id}>
                      <td className={td}>
                        <Link href={`/admin/users/${u.user_id}`} className="flex items-center gap-2 text-white hover:text-violet-300">
                          <AlertTriangle className="size-4 text-amber-300" aria-hidden="true" />
                          {u.email}
                        </Link>
                      </td>
                      <td className={td}>{plans.find((p) => p.id === u.plan)?.name ?? u.plan}</td>
                      <td className={`${td} font-semibold`}>{fmtNumber(Number(u.requests_24h))}</td>
                    </tr>
                  ))
                ) : (
                  <EmptyRow colSpan={3}>Nothing unusual in the last 24 hours.</EmptyRow>
                )}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="By model" id="ai-models">
          <BarList items={report.by_model.map((m) => ({ label: m.model, value: Number(m.requests) }))} />
        </Panel>

        <Panel title="Top users" description={`Most AI requests, last ${days} days`} className="xl:col-span-2" id="ai-top">
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[30rem]">
              <thead className="border-b border-white/8">
                <tr>
                  <th className={th}>User</th>
                  <th className={th}>Plan</th>
                  <th className={th}>Requests</th>
                  <th className={th}>Tokens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {report.top_users.length ? (
                  report.top_users.map((u) => (
                    <tr key={u.user_id}>
                      <td className={td}>
                        <Link href={`/admin/users/${u.user_id}`} className="text-white hover:text-violet-300">
                          {u.email}
                        </Link>
                      </td>
                      <td className={td}>{plans.find((p) => p.id === u.plan)?.name ?? u.plan}</td>
                      <td className={td}>{fmtNumber(Number(u.requests))}</td>
                      <td className={td}>{fmtNumber(Number(u.tokens))}</td>
                    </tr>
                  ))
                ) : (
                  <EmptyRow colSpan={4}>No AI requests in this period.</EmptyRow>
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="AI by plan" description="Which AI tools each plan gets. There are no credits and no daily limits." id="ai-limits">
          <ul className="space-y-2 text-sm">
            {plans
              .filter((p) => p.is_active)
              .map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2">
                  <span className="text-white/80">{p.name}</span>
                  <span className="text-white/60">
                    {p.tier === "free" ? "No AI" : p.tier === "pro" ? "All AI tools" : "Editor AI tools"}
                  </span>
                </li>
              ))}
          </ul>
          <p className="mt-3 text-xs text-white/45">
            Pro-only tools: {Object.entries(aiFeaturePlan).filter(([, t]) => t === "pro").map(([f]) => featureNames[f]).join(", ")}. Change plans in{" "}
            <Link href="/admin/subscriptions" className="text-violet-300 underline">
              Subscriptions
            </Link>
            ; switch AI off, change the model or set token prices in{" "}
            <Link href="/admin/settings" className="text-violet-300 underline">
              Settings
            </Link>
            .
          </p>
          <p className="mt-2 text-xs text-white/45">There are no AI credits or daily limits: access depends only on the plan. Watch costs in the charts above and use “AI tools on” in Settings to stop all AI at once.</p>
        </Panel>
      </div>
    </>
  );
}
