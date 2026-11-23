import Link from "next/link";
import { Activity, BadgeDollarSign, Ban, CreditCard, Crown, FileText, Repeat, Sparkles, TrendingUp, UserPlus, Users, XCircle } from "lucide-react";
import { AreaChart, Donut } from "@/components/admin/charts";
import { fmtDateTime, fmtMoney, fmtNumber } from "@/components/admin/format";
import { Badge, PageTitle, Panel, StatCard } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { getOverview, getSeries, listAudit } from "@/lib/admin/data";

export const metadata = { title: "Overview" };

/** Business overview — every number comes from the database (admin_overview / admin_timeseries). */
export default async function AdminOverviewPage() {
  const admin = await requireAdmin("support");
  const [o, signups, active, revenue, audit] = await Promise.all([getOverview(), getSeries("signups", 30), getSeries("active", 30), getSeries("revenue", 30), listAudit({ page: 1 })]);
  const arr = o.mrr * 12;
  return (
    <>
      <PageTitle title={`Welcome back, ${admin.name.split(" ")[0]}`} description="Live numbers from your database. Revenue is shown in USD (PKR payments converted at the rate in Settings)." />

      {!o.payment_provider_connected ? (
        <p role="note" className="mb-6 rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          No payments have been recorded yet. Connect Stripe and/or Safepay (see Settings → Payments). MRR below is calculated from active paid subscriptions, including ones set by hand.
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total users" value={fmtNumber(o.total_users)} hint={`${fmtNumber(o.suspended_users)} suspended`} icon={Users} tone="purple" />
        <StatCard label="Active users" value={fmtNumber(o.active_users_30d)} hint="Signed in, last 30 days" icon={Activity} tone="blue" />
        <StatCard label="New users" value={fmtNumber(o.new_users_30d)} hint={`${fmtNumber(o.new_users_7d)} in the last 7 days`} icon={UserPlus} tone="green" />
        <StatCard label="Paid subscriptions" value={fmtNumber(o.paid_subscriptions)} hint={`${fmtNumber(o.free_users)} on Free`} icon={Crown} tone="pink" />
        <StatCard label="MRR" value={fmtMoney(o.mrr)} hint="Monthly recurring revenue" icon={TrendingUp} tone="green" />
        <StatCard label="ARR" value={fmtMoney(arr)} hint="MRR × 12" icon={Repeat} tone="purple" />
        <StatCard label="Payments" value={fmtNumber(o.payments_total)} hint={`${fmtMoney(o.revenue_total)} collected`} icon={BadgeDollarSign} tone="blue" />
        <StatCard label="Failed payments" value={fmtNumber(o.payments_failed)} hint={`${fmtNumber(o.past_due_subscriptions)} subscriptions past due`} icon={XCircle} tone="red" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="New sign-ups" description="Last 30 days" className="xl:col-span-2" id="signups">
          <AreaChart data={signups} label="New sign-ups" color="#a855f7" />
        </Panel>
        <Panel title="Users by plan" id="by-plan">
          <Donut
            centerLabel="Users by plan"
            segments={[
              { label: "Free", value: o.free_users },
              { label: "Premium", value: o.premium_subscribers },
              { label: "Pro", value: o.pro_subscribers },
            ]}
          />
          <p className="mt-4 flex items-center gap-2 text-sm text-white/60">
            <Ban className="size-4 text-red-300" aria-hidden="true" />
            {fmtNumber(o.canceled_subscriptions)} cancelled paid subscription{o.canceled_subscriptions === 1 ? "" : "s"}
          </p>
        </Panel>
        <Panel title="Active users per day" description="Users with any activity" className="xl:col-span-2" id="active">
          <AreaChart data={active} label="Active users" color="#38bdf8" />
        </Panel>
        <Panel title="Platform usage" description="Last 30 days" id="usage">
          <ul className="space-y-3 text-sm">
            {[
              { icon: FileText, label: "CVs saved (all time)", value: fmtNumber(o.resumes_total) },
              { icon: FileText, label: "Cover letters (all time)", value: fmtNumber(o.cover_letters_total) },
              { icon: Sparkles, label: "AI requests", value: fmtNumber(o.ai_requests_30d) },
              { icon: CreditCard, label: "PDF downloads", value: fmtNumber(o.pdf_downloads_30d) },
              { icon: BadgeDollarSign, label: "Revenue", value: fmtMoney(o.revenue_30d) },
            ].map((row) => (
              <li key={row.label} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-white/65">
                  <row.icon className="size-4 text-violet-300" aria-hidden="true" />
                  {row.label}
                </span>
                <span className="font-semibold text-white">{row.value}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Revenue" description="Successful payments, last 30 days" className="xl:col-span-2" id="revenue">
          <AreaChart data={revenue} label="Revenue" color="#34d399" />
        </Panel>
        <Panel title="Recent admin activity" actions={<Link href="/admin/logs" className="text-sm font-semibold text-violet-300 hover:underline">View all</Link>} id="recent-admin">
          {audit.rows.length ? (
            <ul className="space-y-3">
              {audit.rows.slice(0, 6).map((entry) => (
                <li key={entry.id} className="text-sm">
                  <p className="text-white/85">
                    <Badge tone="purple">{entry.action}</Badge> <span className="text-white/55">by</span> {entry.admin_email || "system"}
                  </p>
                  <p className="text-xs text-white/45">{fmtDateTime(entry.created_at)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-white/50">No admin actions yet.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
