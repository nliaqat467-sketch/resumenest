"use client";

import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { deleteUserAction, setAccountStatusAction, setRoleAction, updateSubscriptionAction } from "@/app/admin/actions";
import { Panel, adminDanger, adminInput, adminPrimary, adminSecondary } from "@/components/admin/ui";
import { toast } from "@/components/ui/Toaster";
import { hasRole, roleLabels, type AdminRole, type AdminUser, type AdminUserDetail } from "@/types/admin";

interface Props {
  user: AdminUserDetail;
  admin: AdminUser;
  plans: { id: string; name: string }[];
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-white/50">{label}</span>
      {children}
    </label>
  );
}

/** Manage one user. Buttons only appear for roles that are allowed; the server checks again. */
export function UserActions({ user, admin, plans }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [reason, setReason] = useState("");
  const [plan, setPlan] = useState(user.subscription?.plan ?? "free");
  const [status, setStatus] = useState(user.subscription?.status ?? "active");
  const [interval, setInterval] = useState(user.subscription?.billing_interval ?? "monthly");
  const [periodEnd, setPeriodEnd] = useState(user.subscription?.current_period_end?.slice(0, 10) ?? "");
  const [role, setRole] = useState<string>(user.role ?? "");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const self = user.id === admin.id;

  const run = (key: string, task: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) => {
    setBusy(key);
    start(async () => {
      const result = await task();
      setBusy(null);
      if (result.ok) {
        toast.success(result.message ?? "Saved.");
        after?.();
        router.refresh();
      } else toast.error(result.message ?? "Something went wrong.");
    });
  };
  const spin = (key: string) => (busy === key && pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null);

  if (self) {
    return (
      <Panel title="Manage" id="manage">
        <p className="text-sm text-white/60">This is your own account. Other admins manage your access.</p>
      </Panel>
    );
  }

  return (
    <div className="space-y-6">
      {hasRole(admin.role, "admin") ? (
        <Panel title="Subscription" description="Change the plan by hand (for example a free upgrade). No payment is charged or refunded." id="manage-subscription">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Plan">
              <select value={plan} onChange={(e) => setPlan(e.target.value)} className={adminInput}>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Status">
              <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={adminInput}>
                {["active", "trialing", "past_due", "canceled", "expired"].map((s) => (
                  <option key={s} value={s}>
                    {s.replace("_", " ")}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Billing">
              <select value={interval} onChange={(e) => setInterval(e.target.value as typeof interval)} className={adminInput}>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </Field>
            <Field label="Current period ends (optional)">
              <input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} className={adminInput} />
            </Field>
          </div>
          <button type="button" className={`${adminPrimary} mt-4`} disabled={pending} onClick={() => run("sub", () => updateSubscriptionAction({ userId: user.id, plan, status, interval, periodEnd: periodEnd || null }))}>
            {spin("sub")}
            Save Subscription
          </button>
        </Panel>
      ) : null}

      {hasRole(admin.role, "admin") ? (
        <Panel title="Account access" id="manage-access">
          {user.account_status === "suspended" ? (
            <>
              <p className="text-sm text-white/65">
                Suspended{user.suspended_reason ? `: “${user.suspended_reason}”` : ""}. The user can&apos;t sign in or use the app.
              </p>
              <button type="button" className={`${adminPrimary} mt-4`} disabled={pending} onClick={() => run("status", () => setAccountStatusAction(user.id, "active"))}>
                {spin("status")}
                Reactivate Account
              </button>
            </>
          ) : (
            <>
              <Field label="Reason (shown in the audit log)">
                <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="e.g. Spam sign-ups" className={adminInput} />
              </Field>
              <button
                type="button"
                className={`${adminDanger} mt-4`}
                disabled={pending || (user.role !== null && !hasRole(admin.role, "super_admin"))}
                onClick={() => run("status", () => setAccountStatusAction(user.id, "suspended", reason), () => setReason(""))}
              >
                {spin("status")}
                Suspend Account
              </button>
            </>
          )}
        </Panel>
      ) : null}

      {hasRole(admin.role, "super_admin") ? (
        <Panel title="Admin role" description="Support: read-only. Admin: manage users, subscriptions and templates. Super Admin: everything, including pricing and settings." id="manage-role">
          <Field label="Role">
            <select value={role} onChange={(e) => setRole(e.target.value)} className={adminInput}>
              <option value="">No admin access</option>
              {(["support", "admin", "super_admin"] as AdminRole[]).map((r) => (
                <option key={r} value={r}>
                  {roleLabels[r]}
                </option>
              ))}
            </select>
          </Field>
          <button type="button" className={`${adminSecondary} mt-4`} disabled={pending || role === (user.role ?? "")} onClick={() => run("role", () => setRoleAction(user.id, (role || null) as AdminRole | null))}>
            {spin("role")}
            Save Role
          </button>
        </Panel>
      ) : null}

      {hasRole(admin.role, "super_admin") ? (
        <Panel title="Delete account" description="Permanently deletes the account, CVs, cover letters and photos. This can't be undone." id="manage-delete" className="border-red-400/25">
          {user.role ? (
            <p className="text-sm text-amber-200">Remove this person&apos;s admin role before deleting the account.</p>
          ) : (
            <>
              <Field label={`Type ${user.email} to confirm`}>
                <input value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} autoComplete="off" className={adminInput} />
              </Field>
              <button
                type="button"
                className={`${adminDanger} mt-4`}
                disabled={pending || confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()}
                onClick={() => run("delete", () => deleteUserAction(user.id, confirmEmail), () => router.push("/admin/users"))}
              >
                {spin("delete")}
                Delete Permanently
              </button>
            </>
          )}
        </Panel>
      ) : null}
    </div>
  );
}
