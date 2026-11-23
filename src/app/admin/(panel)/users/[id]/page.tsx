import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { UserActions } from "@/components/admin/UserActions";
import { fmtDate, fmtDateTime, fmtMoney, fmtNumber } from "@/components/admin/format";
import { Badge, PageTitle, Panel, planTone, statusTone } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { getPlans, getUserDetail } from "@/lib/admin/data";
import { roleLabels } from "@/types/admin";

export const metadata = { title: "User" };

type Params = Promise<{ id: string }>;

export default async function AdminUserPage({ params }: { params: Params }) {
  const { id } = await params;
  const admin = await requireAdmin("support", `/admin/users/${id}`);
  const [user, plans] = await Promise.all([getUserDetail(id), getPlans()]);
  if (!user) notFound();
  const plan = plans.find((p) => p.id === user.effective_plan);

  const facts: [string, React.ReactNode][] = [
    ["Email", user.email],
    ["Email verified", user.email_confirmed ? "Yes" : "No"],
    ["Sign-in methods", user.providers.join(", ") || "email"],
    ["Country", user.country ?? "—"],
    ["Joined", fmtDateTime(user.created_at)],
    ["Last sign-in", fmtDateTime(user.last_sign_in_at)],
    ["Career level", user.onboarding?.career_level?.replace("_", " ") ?? "—"],
    ["Target job", user.onboarding?.target_job_title || "—"],
  ];

  return (
    <>
      <Link href="/admin/users" className="mb-4 inline-flex min-h-10 items-center gap-1.5 text-sm text-white/60 hover:text-white">
        <ArrowLeft className="size-4" aria-hidden="true" />
        All users
      </Link>
      <PageTitle title={user.full_name || user.email} description={user.email} />
      <div className="mb-6 flex flex-wrap gap-2">
        <Badge tone={statusTone(user.account_status)}>{user.account_status}</Badge>
        <Badge tone={planTone(plan?.tier ?? "free")}>{plan?.name ?? user.effective_plan}</Badge>
        {user.role ? <Badge tone="purple">{roleLabels[user.role]}</Badge> : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <Panel title="Profile" id="profile">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs uppercase tracking-wider text-white/45">{label}</dt>
                  <dd className="mt-0.5 break-words text-sm text-white">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="Usage" id="usage">
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                ["CVs", user.counts.resumes],
                ["Cover letters", user.counts.cover_letters],
                ["PDFs this month", user.counts.pdf_downloads_month],
                ["AI (30 days)", user.counts.ai_requests_30d],
                ["AI (24 hours)", user.counts.ai_requests_24h],
              ].map(([label, value]) => (
                <div key={label as string} className="rounded-2xl bg-white/[0.04] p-3">
                  <dt className="text-xs text-white/50">{label}</dt>
                  <dd className="font-display text-xl font-bold text-white">{fmtNumber(value as number)}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="Subscription" id="subscription">
            {user.subscription ? (
              <dl className="grid gap-3 sm:grid-cols-3">
                {[
                  ["Plan", plans.find((p) => p.id === user.subscription!.plan)?.name ?? user.subscription.plan],
                  ["Status", user.subscription.status.replace("_", " ")],
                  ["Billing", user.subscription.billing_interval],
                  ["Period ends", fmtDate(user.subscription.current_period_end)],
                  ["Cancelled", fmtDate(user.subscription.canceled_at)],
                  ["Last change", fmtDateTime(user.subscription.updated_at)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs uppercase tracking-wider text-white/45">{label}</dt>
                    <dd className="mt-0.5 text-sm capitalize text-white">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-white/50">No subscription record.</p>
            )}
            <h3 className="mt-5 text-sm font-semibold text-white">Payments</h3>
            {user.payments.length ? (
              <ul className="mt-2 divide-y divide-white/5 text-sm">
                {user.payments.map((p, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="text-white/70">{fmtDateTime(p.created_at)}</span>
                    <span className="flex items-center gap-2">
                      <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                      <span className="font-semibold text-white">{fmtMoney(Number(p.amount), p.currency)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-white/50">No payments recorded.</p>
            )}
          </Panel>

          <Panel title="Account activity" description="Latest 30 events" id="activity">
            {user.activity.length ? (
              <ol className="space-y-2.5">
                {user.activity.map((a, i) => (
                  <li key={i} className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="text-white/85">{a.description}</span>
                    <span className="text-xs text-white/45">{fmtDateTime(a.created_at)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-white/50">No activity yet.</p>
            )}
          </Panel>
        </div>

        <UserActions user={user} admin={admin} plans={plans.filter((p) => p.is_active).map((p) => ({ id: p.id, name: p.name }))} />
      </div>
    </>
  );
}
