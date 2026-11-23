import { Download, Percent, TrendingUp, Users } from "lucide-react";
import { RangePicker } from "@/components/admin/RangePicker";
import { AreaChart } from "@/components/admin/charts";
import { fmtMoney, fmtNumber } from "@/components/admin/format";
import { Badge, EmptyRow, PageTitle, Panel, StatCard, adminSecondary, planTone, td, th } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { getOverview, getPlanReport, getSeries } from "@/lib/admin/data";

export const metadata = { title: "Analytics" };

type Search = Promise<{ days?: string }>;

const exports = [
  ["growth", "Daily growth & engagement"],
  ["plans", "Plan performance"],
  ["users", "All users"],
  ["subscriptions", "Subscriptions"],
  ["payments", "Payments"],
  ["ai", "AI usage by tool"],
] as const;

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Search }) {
  await requireAdmin("support");
  const raw = Number((await searchParams).days);
  const days = [7, 30, 90, 365].includes(raw) ? raw : 90;
  const [overview, plans, signups, active, resumes, downloads, ai, revenue] = await Promise.all([
    getOverview(),
    getPlanReport(),
    getSeries("signups", days),
    getSeries("active", days),
    getSeries("resumes", days),
    getSeries("downloads", days),
    getSeries("ai", days),
    getSeries("revenue", days),
  ]);
  const sum = (s: { value: number }[]) => s.reduce((t, p) => t + p.value, 0);
  const avgActive = active.length ? sum(active) / active.length : 0;

  return (
    <>
      <PageTitle title="Analytics & Reports" description="Growth, revenue, conversion and engagement from your database." actions={<RangePicker basePath="/admin/analytics" days={days} />} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="New users" value={fmtNumber(sum(signups))} hint={`Last ${days} days`} icon={Users} tone="purple" />
        <StatCard label="Conversion rate" value={`${plans.conversion_rate}%`} hint={`${fmtNumber(plans.paying_users)} of ${fmtNumber(plans.total_users)} users pay`} icon={Percent} tone="pink" />
        <StatCard label="Avg. daily active" value={fmtNumber(avgActive)} hint="Users with activity per day" icon={TrendingUp} tone="blue" />
        <StatCard label="Revenue" value={fmtMoney(sum(revenue))} hint={`Last ${days} days · MRR ${fmtMoney(overview.mrr)}`} icon={TrendingUp} tone="green" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="User growth" description="New sign-ups per day" id="growth">
          <AreaChart data={signups} label="New sign-ups" color="#a855f7" />
        </Panel>
        <Panel title="Revenue" description="Successful payments per day" id="revenue-chart">
          <AreaChart data={revenue} label="Revenue" color="#34d399" format={(v) => fmtMoney(v)} />
        </Panel>
        <Panel title="Engagement" description="Active users per day" id="engagement">
          <AreaChart data={active} label="Active users" color="#38bdf8" />
        </Panel>
        <Panel title="CVs created" description="New CVs per day" id="cvs">
          <AreaChart data={resumes} label="CVs created" color="#f472b6" />
        </Panel>
        <Panel title="PDF downloads" id="downloads">
          <AreaChart data={downloads} label="PDF downloads" color="#fbbf24" />
        </Panel>
        <Panel title="AI usage" description="Completed AI requests per day" id="ai-usage">
          <AreaChart data={ai} label="AI requests" color="#c084fc" />
        </Panel>
      </div>

      <Panel title="Plan performance" className="mt-6" id="plan-performance">
        <div className="-mx-4 overflow-x-auto sm:mx-0">
          <table className="w-full min-w-[44rem]">
            <thead className="border-b border-white/8">
              <tr>
                <th className={th}>Plan</th>
                <th className={th}>Price</th>
                <th className={th}>Users now</th>
                <th className={th}>Active subs</th>
                <th className={th}>Cancelled</th>
                <th className={th}>MRR</th>
                <th className={th}>Revenue (all time)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {plans.plans.length ? (
                plans.plans.map((p) => (
                  <tr key={p.id}>
                    <td className={td}>
                      <Badge tone={planTone(p.tier)}>{p.name}</Badge>
                      {!p.is_active ? <span className="ml-1 text-xs text-white/45">inactive</span> : null}
                    </td>
                    <td className={td}>{fmtMoney(p.price_monthly)}/mo</td>
                    <td className={td}>{fmtNumber(p.users)}</td>
                    <td className={td}>{fmtNumber(p.active_subscriptions)}</td>
                    <td className={td}>{fmtNumber(p.canceled)}</td>
                    <td className={`${td} font-semibold`}>{fmtMoney(p.mrr)}</td>
                    <td className={td}>{fmtMoney(p.revenue)}</td>
                  </tr>
                ))
              ) : (
                <EmptyRow colSpan={7}>No plans.</EmptyRow>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Export reports (CSV)" description="Opens in Excel or Google Sheets." className="mt-6" id="exports">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {exports.map(([key, label]) => (
            <a key={key} href={`/admin/export?report=${key}&days=${days}`} className={adminSecondary}>
              <Download className="size-4" aria-hidden="true" />
              {label}
            </a>
          ))}
        </div>
      </Panel>
    </>
  );
}
