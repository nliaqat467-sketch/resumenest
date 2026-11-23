import Link from "next/link";
import { Download } from "lucide-react";
import { PlansManager } from "@/components/admin/PlansManager";
import { fmtDate, fmtDateTime, fmtMoney } from "@/components/admin/format";
import { Badge, EmptyRow, PageTitle, Pagination, Panel, adminInput, adminPrimary, adminSecondary, statusTone, td, th } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { getPlans, listPayments, listSubscriptions } from "@/lib/admin/data";
import { RefundButton } from "@/components/admin/RefundButton";
import { hasRole } from "@/types/admin";

export const metadata = { title: "Subscriptions" };

type Search = Promise<Record<string, string | undefined>>;

export default async function AdminSubscriptionsPage({ searchParams }: { searchParams: Search }) {
  const admin = await requireAdmin("support");
  const canRefund = hasRole(admin.role, "super_admin");
  const params = await searchParams;
  const status = params.status ?? "";
  const plan = params.plan ?? "";
  const page = Number(params.page) || 1;
  const payStatus = params.pay ?? "";
  const [plans, subs, payments] = await Promise.all([getPlans(), listSubscriptions(status, plan, page), listPayments(payStatus, 1)]);
  const planName = (id: string | null) => plans.find((p) => p.id === id)?.name ?? id ?? "—";

  return (
    <>
      <PageTitle title="Subscriptions" description="Plans and prices, every user's subscription, and payment history." />
      <div className="space-y-6">
        <Panel title="Plans & pricing" description="What each plan costs and unlocks. Edits appear on the pricing page and apply to users right away." id="plans">
          <PlansManager plans={plans} canEdit={hasRole(admin.role, "super_admin")} />
        </Panel>

        <Panel
          title="Subscriptions"
          id="subs"
          actions={
            <a href="/admin/export?report=subscriptions" className={adminSecondary}>
              <Download className="size-4" aria-hidden="true" />
              CSV
            </a>
          }
        >
          <form method="get" className="mb-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <label>
              <span className="sr-only">Status</span>
              <select name="status" defaultValue={status} className={adminInput}>
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="trialing">Trialing</option>
                <option value="past_due">Past due</option>
                <option value="canceled">Cancelled / expired</option>
              </select>
            </label>
            <label>
              <span className="sr-only">Plan</span>
              <select name="plan" defaultValue={plan} className={adminInput}>
                <option value="">All plans</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className={adminPrimary}>
              Filter
            </button>
          </form>
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[46rem]">
              <thead className="border-b border-white/8">
                <tr>
                  <th className={th}>User</th>
                  <th className={th}>Plan</th>
                  <th className={th}>Status</th>
                  <th className={th}>Billing</th>
                  <th className={th}>Period ends</th>
                  <th className={th}>Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {subs.rows.length ? (
                  subs.rows.map((s) => (
                    <tr key={s.user_id}>
                      <td className={td}>
                        <Link href={`/admin/users/${s.user_id}`} className="text-white hover:text-violet-300">
                          {s.email}
                        </Link>
                      </td>
                      <td className={td}>{planName(s.plan)}</td>
                      <td className={td}>
                        <Badge tone={statusTone(s.status)}>{s.status.replace("_", " ")}</Badge>
                      </td>
                      <td className={`${td} capitalize`}>{s.billing_interval}</td>
                      <td className={td}>{fmtDate(s.current_period_end)}</td>
                      <td className={td}>{fmtDate(s.updated_at)}</td>
                    </tr>
                  ))
                ) : (
                  <EmptyRow colSpan={6}>No subscriptions match.</EmptyRow>
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={subs.total} perPage={50} basePath="/admin/subscriptions" params={{ status, plan }} />
          <p className="mt-3 text-xs text-white/45">To change someone&apos;s plan or status, open the user and use “Subscription”.</p>
        </Panel>

        <Panel
          title="Payment history"
          description="Payments verified with Stripe or Safepay on the server. Failed payments show the reason."
          id="payments"
          actions={
            <a href="/admin/export?report=payments" className={adminSecondary}>
              <Download className="size-4" aria-hidden="true" />
              CSV
            </a>
          }
        >
          <form method="get" className="mb-4 flex gap-2">
            <label className="flex-1">
              <span className="sr-only">Payment status</span>
              <select name="pay" defaultValue={payStatus} className={adminInput}>
                <option value="">All payments</option>
                <option value="succeeded">Succeeded</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
                <option value="pending">Pending</option>
              </select>
            </label>
            <button type="submit" className={adminPrimary}>
              Filter
            </button>
          </form>
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[40rem]">
              <thead className="border-b border-white/8">
                <tr>
                  <th className={th}>Date</th>
                  <th className={th}>User</th>
                  <th className={th}>Plan</th>
                  <th className={th}>Amount</th>
                  <th className={th}>Status</th>
                  <th className={th}>Gateway</th>
                  <th className={th}>Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {payments.rows.length ? (
                  payments.rows.map((p) => (
                    <tr key={p.id}>
                      <td className={td}>{fmtDateTime(p.created_at)}</td>
                      <td className={td}>{p.email ?? "deleted user"}</td>
                      <td className={td}>{planName(p.plan)}</td>
                      <td className={`${td} font-semibold`}>
                        {fmtMoney(p.amount, p.currency)}
                        {p.currency !== "USD" && p.amount_usd !== null ? <span className="block text-xs font-normal text-white/45">≈ {fmtMoney(p.amount_usd, "USD")}</span> : null}
                        {p.billing_interval ? <span className="block text-xs font-normal text-white/45">{p.billing_interval}</span> : null}
                      </td>
                      <td className={td}>
                        <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                        {p.failure_reason ? <span className="block text-xs text-red-300">{p.failure_reason}</span> : null}
                      </td>
                      <td className={td}>{p.provider || "—"}</td>
                      <td className={td}>
                        {p.invoice_number ?? "—"}
                        {canRefund && p.status === "succeeded" ? <RefundButton paymentId={p.id} label={`${fmtMoney(p.amount, p.currency)} ${p.email ?? ""}`} /> : null}
                      </td>
                    </tr>
                  ))
                ) : (
                  <EmptyRow colSpan={7}>No payments recorded yet.</EmptyRow>
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}
