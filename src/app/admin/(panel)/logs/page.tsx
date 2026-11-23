import Link from "next/link";
import { Download } from "lucide-react";
import { fmtDateTime } from "@/components/admin/format";
import { Badge, EmptyRow, PageTitle, Pagination, Panel, adminInput, adminPrimary, adminSecondary, td, th } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { LOGS_PER_PAGE, listAudit } from "@/lib/admin/data";
import { roleLabels, type AdminRole } from "@/types/admin";

export const metadata = { title: "Activity Logs" };

type Search = Promise<Record<string, string | undefined>>;

const actionGroups = [
  ["", "All actions"],
  ["user.", "Users"],
  ["subscription.", "Subscriptions"],
  ["plan.", "Plans & pricing"],
  ["template.", "Templates"],
  ["category.", "Categories"],
  ["cover_template.", "Cover letter templates"],
  ["settings.", "Settings"],
  ["admin.", "Admin sign-ins"],
] as const;

/** Show a short "what changed" line for common entries. */
function summary(details: Record<string, unknown>): string {
  const d = details as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (d.changed && typeof d.changed === "object") return Object.entries(d.changed).map(([k, v]) => `${k}: ${JSON.stringify((v as { from: unknown }).from)} → ${JSON.stringify((v as { to: unknown }).to)}`).join("; ");
  if (d.before && d.after) {
    const keys = Object.keys(d.after).filter((k) => JSON.stringify(d.before?.[k]) !== JSON.stringify(d.after[k]));
    return keys.length ? keys.map((k) => `${k}: ${JSON.stringify(d.before?.[k])} → ${JSON.stringify(d.after[k])}`).join("; ") : "no changes";
  }
  if (d.from !== undefined || d.to !== undefined) return `${JSON.stringify(d.from)} → ${JSON.stringify(d.to)}`;
  if (d.reason) return `reason: ${d.reason}`;
  if (d.email) return String(d.email);
  return Object.keys(d).length ? JSON.stringify(d) : "";
}

export default async function AdminLogsPage({ searchParams }: { searchParams: Search }) {
  await requireAdmin("support");
  const params = await searchParams;
  const filters = { action: params.action ?? "", admin: params.admin ?? "", page: Number(params.page) || 1 };
  const { rows, total } = await listAudit(filters);

  return (
    <>
      <PageTitle
        title="Activity Logs"
        description="Every admin change, with who, when and what changed. Entries can't be edited or deleted."
        actions={
          <a href="/admin/export?report=audit" className={adminSecondary}>
            <Download className="size-4" aria-hidden="true" />
            Export CSV
          </a>
        }
      />
      <Panel title="Audit log" id="audit">
        <form method="get" className="mb-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <label>
            <span className="sr-only">Action type</span>
            <select name="action" defaultValue={filters.action} className={adminInput}>
              {actionGroups.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Admin email</span>
            <input name="admin" defaultValue={filters.admin} placeholder="Admin email…" className={adminInput} />
          </label>
          <button type="submit" className={adminPrimary}>
            Filter
          </button>
        </form>
        <div className="-mx-4 overflow-x-auto sm:mx-0">
          <table className="w-full min-w-[48rem]">
            <thead className="border-b border-white/8">
              <tr>
                <th className={th}>Date & time</th>
                <th className={th}>Admin</th>
                <th className={th}>Action</th>
                <th className={th}>Target</th>
                <th className={th}>Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.length ? (
                rows.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className={`${td} whitespace-nowrap`}>{fmtDateTime(r.created_at)}</td>
                    <td className={td}>
                      <span className="block">{r.admin_email || "—"}</span>
                      <span className="text-xs text-white/45">{roleLabels[r.admin_role as AdminRole] ?? r.admin_role}</span>
                    </td>
                    <td className={td}>
                      <Badge tone="purple">{r.action}</Badge>
                    </td>
                    <td className={td}>
                      {r.target_type === "user" && r.target_id ? (
                        <Link href={`/admin/users/${r.target_id}`} className="text-violet-300 hover:underline">
                          user
                        </Link>
                      ) : (
                        <span>
                          {r.target_type} {r.target_id ? <span className="text-white/50">{r.target_id}</span> : null}
                        </span>
                      )}
                    </td>
                    <td className={`${td} max-w-md break-words text-xs text-white/65`}>{summary(r.details) || "—"}</td>
                  </tr>
                ))
              ) : (
                <EmptyRow colSpan={5}>No admin activity matches.</EmptyRow>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={filters.page} total={total} perPage={LOGS_PER_PAGE} basePath="/admin/logs" params={{ action: filters.action, admin: filters.admin }} />
      </Panel>
    </>
  );
}
