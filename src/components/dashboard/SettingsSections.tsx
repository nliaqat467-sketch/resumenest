"use client";

import { Camera, Download, KeyRound, Mail, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import {
  changePasswordAction,
  deleteAccountAction,
  removeAvatarAction,
  requestEmailChangeAction,
  sendPasswordResetEmailAction,
  updatePreferencesAction,
  updateProfileAction,
  uploadAvatarAction,
} from "@/app/dashboard/actions";
import { FormMessage, PasswordInput, PasswordStrength } from "@/components/auth/AuthFields";
import { UserAvatar } from "@/components/dashboard/UserAvatar";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field, Input, Select } from "@/components/ui/Input";
import { toast } from "@/components/ui/Toaster";
import { countries, currencies, languages } from "@/config/countries";
import { initialActionState, type ActionState } from "@/lib/flash-shared";
import { readPhoto } from "@/lib/resume/document";
import { formatDate } from "@/lib/utils";
import type { DashboardUser, UserPreferences } from "@/types/dashboard";

/** Shows a toast whenever a server action finishes. */
function useResultToast(state: ActionState) {
  useEffect(() => {
    if (!state.message) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);
}

export function SettingsCard({ id, title, description, icon, children }: { id: string; title: string; description: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 rounded-4xl bg-white p-5 shadow-card ring-1 ring-ink/5 sm:p-7">
      <div className="mb-6 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-purple/10 text-brand-purple">{icon}</span>
        <div>
          <h2 id={`${id}-title`} className="type-h3 text-ink">
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-ink-soft">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Personal information                                               */
/* ------------------------------------------------------------------ */
export function PersonalInfoSection({ user }: { user: DashboardUser }) {
  const [state, action, pending] = useActionState(updateProfileAction, initialActionState);
  const [emailState, emailAction, emailPending] = useActionState(requestEmailChangeAction, initialActionState);
  useResultToast(state);
  useResultToast(emailState);

  return (
    <SettingsCard id="personal" title="Personal information" description="Your name and country appear on your profile." icon={<UserRound className="size-5" />}>
      <AvatarUploader user={user} />

      <form action={action} noValidate className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field id="fullName" label="Full name" error={state.fieldErrors?.fullName}>
          <Input id="fullName" name="fullName" defaultValue={user.fullName} autoComplete="name" invalid={Boolean(state.fieldErrors?.fullName)} />
        </Field>
        <Field id="country" label="Country" error={state.fieldErrors?.country}>
          <Select id="country" name="country" defaultValue={user.country ?? ""}>
            <option value="">Not set</option>
            {countries.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" loading={pending}>
            {pending ? "Saving…" : "Save Changes"}
          </Button>
        </div>
      </form>

      <div className="mt-8 border-t border-ink/8 pt-6">
        <p className="text-sm font-semibold text-ink">Email address</p>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
          {user.email}
          <span className={user.emailVerified ? "rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700" : "rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700"}>
            {user.emailVerified ? "Verified" : "Not verified"}
          </span>
        </p>
        {user.pendingEmail ? <p className="mt-2 text-xs text-amber-700">Waiting for you to confirm the change to {user.pendingEmail}.</p> : null}
        <form action={emailAction} noValidate className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex-1">
            <Field id="newEmail" label="Change email" error={emailState.fieldErrors?.newEmail}>
              <Input id="newEmail" name="newEmail" type="email" inputMode="email" placeholder="new@example.com" icon={<Mail className="size-5" />} invalid={Boolean(emailState.fieldErrors?.newEmail)} />
            </Field>
          </div>
          <Button type="submit" variant="secondary" className="sm:mt-7" loading={emailPending}>
            Send Confirmation
          </Button>
        </form>
      </div>
    </SettingsCard>
  );
}

function AvatarUploader({ user }: { user: DashboardUser }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [preview, setPreview] = useState<string | null>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      // Resize/compress in the browser (max 512px JPEG) before uploading.
      const dataUrl = await readPhoto(file, 512);
      setPreview(dataUrl);
      const blob = await (await fetch(dataUrl)).blob();
      const formData = new FormData();
      formData.append("avatar", new File([blob], "avatar.jpg", { type: "image/jpeg" }));
      startTransition(async () => {
        const result = await uploadAvatarAction(initialActionState, formData);
        if (result.ok) toast.success(result.message ?? "Updated");
        else {
          setPreview(null);
          toast.error(result.message ?? "Upload failed");
        }
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read this image.");
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-mist/60 p-4 sm:flex-row">
      <div className="relative">
        <UserAvatar name={user.fullName} src={preview ?? user.avatarUrl} className="size-20 text-2xl" />
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label="Change profile picture"
          className="absolute -bottom-1 -right-1 flex size-9 items-center justify-center rounded-full bg-white text-brand-purple shadow-card ring-1 ring-ink/10"
        >
          <Camera className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="flex-1 text-center sm:text-left">
        <p className="text-sm font-semibold text-ink">Profile picture</p>
        <p className="text-xs text-ink-soft">JPG, PNG or WebP. We resize it for you.</p>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={() => input.current?.click()} loading={pending}>
          {pending ? "Uploading…" : "Upload"}
        </Button>
        {user.avatarUrl || preview ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await removeAvatarAction();
                setPreview(null);
                if (result.ok) toast.success(result.message ?? "Removed");
                else toast.error(result.message ?? "Failed");
              })
            }
          >
            Remove
          </Button>
        ) : null}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => onFile(event.target.files?.[0])} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Security                                                           */
/* ------------------------------------------------------------------ */
export function SecuritySection({ user }: { user: DashboardUser }) {
  const [state, action, pending] = useActionState(changePasswordAction, initialActionState);
  const [password, setPassword] = useState("");
  const [resetPending, startReset] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  useResultToast(state);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      setPassword("");
    }
  }, [state]);

  const info = [
    { label: "Email verification", value: user.emailVerified ? "Verified" : "Not verified" },
    { label: "Sign-in methods", value: user.providers.map((provider) => (provider === "email" ? "Email & password" : provider[0].toUpperCase() + provider.slice(1))).join(", ") },
    { label: "Last sign-in", value: formatDate(user.lastSignInAt) },
    { label: "Account created", value: formatDate(user.createdAt) },
  ];

  return (
    <SettingsCard id="security" title="Security" description="Keep your account safe." icon={<ShieldCheck className="size-5" />}>
      <dl className="grid gap-3 sm:grid-cols-2">
        {info.map((item) => (
          <div key={item.label} className="rounded-2xl bg-mist/60 px-4 py-3">
            <dt className="text-xs text-ink-soft">{item.label}</dt>
            <dd className="mt-0.5 text-sm font-semibold text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 border-t border-ink/8 pt-6">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <KeyRound className="size-4 text-brand-purple" aria-hidden="true" />
          Change password
        </h3>
        {user.hasPassword ? (
          <form ref={formRef} action={action} noValidate className="mt-4 grid gap-4 sm:max-w-md">
            <PasswordInput id="currentPassword" label="Current password" autoComplete="current-password" error={state.fieldErrors?.currentPassword} />
            <div>
              <PasswordInput id="newPassword" label="New password" autoComplete="new-password" value={password} onChange={setPassword} error={state.fieldErrors?.newPassword} />
              <PasswordStrength password={password} />
            </div>
            <PasswordInput id="confirmNewPassword" label="Confirm new password" autoComplete="new-password" error={state.fieldErrors?.confirmNewPassword} />
            <div>
              <Button type="submit" loading={pending}>
                {pending ? "Updating…" : "Update Password"}
              </Button>
            </div>
          </form>
        ) : (
          <p className="mt-3 text-sm text-ink-soft">You sign in with Google, so there&apos;s no password yet. Use the reset link below to create one.</p>
        )}
        <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-mist/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-soft">Forgot your current password? We&apos;ll email you a secure reset link.</p>
          <Button
            variant="secondary"
            size="sm"
            loading={resetPending}
            onClick={() =>
              startReset(async () => {
                const result = await sendPasswordResetEmailAction();
                if (result.ok) toast.success(result.message ?? "Sent");
                else toast.error(result.message ?? "Failed");
              })
            }
          >
            Send Reset Link
          </Button>
        </div>
      </div>
    </SettingsCard>
  );
}

/* ------------------------------------------------------------------ */
/* Preferences                                                        */
/* ------------------------------------------------------------------ */
export function PreferencesSection({ preferences, icon }: { preferences: UserPreferences; icon: ReactNode }) {
  const [state, action, pending] = useActionState(updatePreferencesAction, initialActionState);
  useResultToast(state);
  return (
    <SettingsCard id="preferences" title="Preferences" description="Saved to your account." icon={icon}>
      <form action={action} className="grid gap-4 sm:grid-cols-3">
        <Field id="language" label="Language">
          <Select id="language" name="language" defaultValue={preferences.language}>
            {languages.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="theme" label="Theme">
          <Select id="theme" name="theme" defaultValue={preferences.theme}>
            <option value="system">Match my device</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </Select>
        </Field>
        <Field id="currency" label="Currency">
          <Select id="currency" name="currency" defaultValue={preferences.currency}>
            {currencies.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </Select>
        </Field>
        <p className="text-xs text-ink-soft sm:col-span-3">
          Your choices are saved now. Translated screens, the dark dashboard theme and local-currency prices will follow these settings as they launch.
        </p>
        <div className="sm:col-span-3">
          <Button type="submit" loading={pending}>
            {pending ? "Saving…" : "Save Preferences"}
          </Button>
        </div>
      </form>
    </SettingsCard>
  );
}

/* ------------------------------------------------------------------ */
/* Account management                                                 */
/* ------------------------------------------------------------------ */
export function AccountManagementSection({ user, icon }: { user: DashboardUser; icon: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(deleteAccountAction, initialActionState);
  const [typed, setTyped] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.message && !state.ok) toast.error(state.message);
  }, [state]);

  return (
    <SettingsCard id="account" title="Account management" description="Download your data or close your account." icon={icon}>
      <div className="grid gap-3 sm:grid-cols-2">
        <a href="/api/account/export" download className="flex items-center gap-3 rounded-2xl p-4 ring-1 ring-ink/10 transition hover:ring-brand-purple/40">
          <Download className="size-5 text-brand-purple" aria-hidden="true" />
          <span>
            <span className="block text-sm font-semibold text-ink">Export account data</span>
            <span className="block text-xs text-ink-soft">Download a JSON copy of your data</span>
          </span>
        </a>
        <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-3 rounded-2xl p-4 text-left ring-1 ring-red-200 transition hover:bg-red-50">
          <Trash2 className="size-5 text-danger" aria-hidden="true" />
          <span>
            <span className="block text-sm font-semibold text-danger">Delete account</span>
            <span className="block text-xs text-ink-soft">Permanently remove your account and data</span>
          </span>
        </button>
      </div>

      <ConfirmDialog
        open={open}
        title="Delete your account permanently?"
        description="Your profile, preferences, saved templates and activity will be erased. This can't be undone."
        confirmLabel={pending ? "Deleting…" : "Delete My Account"}
        onClose={() => {
          setOpen(false);
          setTyped("");
        }}
        onConfirm={() => {
          if (typed === "DELETE" && !pending) formRef.current?.requestSubmit();
          else toast.error('Type DELETE to confirm.');
        }}
      >
        <form ref={formRef} action={action} className="mt-5 space-y-4" noValidate>
          {state.message && !state.ok ? <FormMessage tone="error">{state.message}</FormMessage> : null}
          <Field id="confirmation" label='Type "DELETE" to confirm' error={state.fieldErrors?.confirmation}>
            <Input id="confirmation" name="confirmation" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="DELETE" />
          </Field>
          {user.hasPassword ? <PasswordInput id="password" label="Your password" autoComplete="current-password" error={state.fieldErrors?.password} /> : null}
        </form>
      </ConfirmDialog>
    </SettingsCard>
  );
}
