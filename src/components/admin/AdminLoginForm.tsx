"use client";

import { Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { useActionState } from "react";
import { adminLoginAction, type AdminLoginState } from "@/app/admin/actions";
import { adminInput, adminPrimary } from "@/components/admin/ui";

export function AdminLoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action, pending] = useActionState<AdminLoginState, FormData>(adminLoginAction, { ok: false });
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      {notice && !state.message ? (
        <p role="status" className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-sm text-amber-200">
          {notice}
        </p>
      ) : null}
      {state.message ? (
        <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2.5 text-sm text-red-200">
          {state.message}
        </p>
      ) : null}
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-white/80">Admin email</span>
        <input name="email" type="email" autoComplete="username" required defaultValue={state.values?.email ?? ""} className={adminInput} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-white/80">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className={adminInput} />
      </label>
      <button type="submit" disabled={pending} className={`${adminPrimary} w-full`}>
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LockKeyhole className="size-4" aria-hidden="true" />}
        {pending ? "Checking…" : "Sign in to Admin"}
      </button>
      <p className="flex items-center justify-center gap-1.5 text-xs text-white/45">
        <ShieldCheck className="size-3.5" aria-hidden="true" />
        Only accounts with an admin role can sign in here. Attempts are rate limited.
      </p>
    </form>
  );
}
