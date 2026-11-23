import Link from "next/link";
import { Download, Search } from "lucide-react";
import { fmtDate, fmtNumber } from "@/components/admin/format";
import { Badge, EmptyRow, PageTitle, Pagination, Panel, adminInput, adminPrimary, adminSecondary, planTone, statusTone, td, th } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { USERS_PER_PAGE, getPlans, listUsers } from "@/lib/admin/data";
import { roleLabels } from "@/types/admin";

export const metadata = { title: "Users" };

type Search = Promise<Record<string, string | undefined>>;

export default async function AdminUsersPage({ searchParams }: { searchParams: Search }) {
  await requireAdmin("support");
  const params = await searchParams;
  const filters = { search: params.q ?? "", plan: params.plan ?? "", status: params.status ?? "", role: params.role ?? "", page: Number(params.page) || 1 };
  const [{ rows, total }, plans] = await Promise.all([listUsers(filters), getPlans()]);
  const tierOf = (id: string) => plans.find((p) => p.id === id)?.tier ?? "free";
  const nameOf = (id: string) => plans.find((p) => p.id === id)?.name ?? id;

  return (
    <>
      <PageTitle
        title="Users"
        description="Everyone who has signed up. CV and cover letter content stays private — admins only see counts."
        actions={
          <a href="/admin/export?report=users" className={adminSecondary}>
            <Download className="size-4" aria-hidden="true" />
            Export CSV
          </a>
        }
      />
      <Panel title="Find users" id="find-users">
        <form method="get" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]">
          <label className="relative">
            <span className="sr-only">Search by name or email</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
            <input name="q" defaultValue={filters.search} placeholder="Search name or email…" className={`${adminInput} pl-9`} />
          </label>
          <label>
            <span className="sr-only">Plan</span>
            <select name="plan" defaultValue={filters.plan} className={adminInput}>
              <option value="">All plans</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Account status</span>
            <select name="status" defaultValue={filters.status} className={adminInput}>
              <option value="">Any status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Role</span>
            <select name="role" defaultValue={filters.role} className={adminInput}>
              <option value="">Any role</option>
              <option value="user">Regular users</option>
              <option value="support">Support</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </label>
          <button type="submit" className={adminPrimary}>
            Filter
          </button>
        </form>

        <div className="mt-4 -mx-4 overflow-x-auto sm:mx-0">
          <table className="w-full min-w-[46rem]">
            <thead className="border-b border-white/8">
              <tr>
                <th className={th}>User</th>
                <th className={th}>Plan</th>
                <th className={th}>Status</th>
                <th className={th}>CVs</th>
                <th className={th}>AI (30d)</th>
                <th className={th}>Joined</th>
                <th className={th}>Last sign-in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.length ? (
                rows.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.03]">
                    <td className={td}>
                      <Link href={`/admin/users/${u.id}`} className="group block">
                        <span className="block font-semibold text-white group-hover:text-violet-300">{u.full_name || "—"}</span>
                        <span className="block text-xs text-white/50">{u.email}</span>
                      </Link>
                      {u.role ? <Badge tone="purple">{roleLabels[u.role]}</Badge> : null}
                    </td>
                    <td className={td}>
                      <Badge tone={planTone(tierOf(u.plan))}>{nameOf(u.plan)}</Badge>
                      {u.subscription_status !== "active" ? (
                        <span className="ml-1">
                          <Badge tone={statusTone(u.subscription_status)}>{u.subscription_status}</Badge>
                        </span>
                      ) : null}
                    </td>
                    <td className={td}>
                      <Badge tone={statusTone(u.account_status)}>{u.account_status}</Badge>
                      {!u.email_confirmed ? <span className="mt-1 block text-xs text-amber-300">unverified</span> : null}
                    </td>
                    <td className={td}>{fmtNumber(u.resume_count)}</td>
                    <td className={td}>{fmtNumber(u.ai_requests_30d)}</td>
                    <td className={td}>{fmtDate(u.created_at)}</td>
                    <td className={td}>{fmtDate(u.last_sign_in_at)}</td>
                  </tr>
                ))
              ) : (
                <EmptyRow colSpan={7}>No users match these filters.</EmptyRow>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={filters.page} total={total} perPage={USERS_PER_PAGE} basePath="/admin/users" params={{ q: filters.search, plan: filters.plan, status: filters.status, role: filters.role }} />
      </Panel>
    </>
  );
}
