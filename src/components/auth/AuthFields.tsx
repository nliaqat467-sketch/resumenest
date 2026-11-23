"use client";

import { Check, Eye, EyeOff, Info, Lock, TriangleAlert } from "lucide-react";
import { useActionState, useState, type ReactNode } from "react";
import { googleSignInAction } from "@/app/(auth)/actions";
import { Field, Input } from "@/components/ui/Input";
import { publicEnv } from "@/lib/env";
import { initialActionState } from "@/lib/flash-shared";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";
import { passwordRules, passwordScore } from "@/lib/validation";

/** Password input with a show/hide toggle. */
export function PasswordInput({
  id,
  label,
  error,
  value,
  onChange,
  autoComplete,
  placeholder,
}: {
  id: string;
  label: string;
  error?: string;
  value?: string;
  onChange?: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Field id={id} label={label} error={error}>
      <Input
        id={id}
        name={id}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        invalid={Boolean(error)}
        icon={<Lock className="size-5" />}
        {...(onChange ? { value, onChange: (event) => onChange(event.target.value) } : {})}
        trailing={
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            className="mr-0.5 flex size-11 items-center justify-center rounded-full text-ink-soft hover:text-ink"
          >
            {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        }
      />
    </Field>
  );
}

const strengthLabels = ["Too weak", "Too weak", "Weak", "Fair", "Good", "Strong"];
const strengthColors = ["bg-danger", "bg-danger", "bg-danger", "bg-warning", "bg-brand-blue", "bg-success"];

/** Live password requirement checklist + strength bar. */
export function PasswordStrength({ password }: { password: string }) {
  const score = passwordScore(password);
  return (
    <div className="mt-2.5" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1">
          {[1, 2, 3, 4, 5].map((step) => (
            <span key={step} className={cn("h-1.5 flex-1 rounded-full transition-colors", password && step <= score ? strengthColors[score] : "bg-ink/10")} />
          ))}
        </div>
        <span className="w-16 text-right text-xs font-semibold text-ink-soft">{password ? strengthLabels[score] : ""}</span>
      </div>
      <ul className="mt-2 grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2">
        {passwordRules.map((rule) => {
          const ok = rule.test(password);
          return (
            <li key={rule.id} className={cn("flex items-center gap-1.5 text-xs transition-colors", ok ? "text-success" : "text-ink-soft")}>
              <Check className={cn("size-3.5", ok ? "opacity-100" : "opacity-30")} strokeWidth={3} aria-hidden="true" />
              {rule.label}
              <span className="sr-only">{ok ? "(done)" : "(missing)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Real Google OAuth when configured; otherwise a clearly disabled button. Never fakes a sign-in. */
export function GoogleButton({ next = "/dashboard", label = "Continue with Google" }: { next?: string; label?: string }) {
  const [state, action, pending] = useActionState(googleSignInAction, initialActionState);
  const enabled = isSupabaseConfigured && publicEnv.googleAuthEnabled;

  return (
    <form action={action}>
      <input type="hidden" name="next" value={next} />
      <button
        type="submit"
        disabled={!enabled || pending}
        aria-describedby={!enabled ? "google-note" : undefined}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-ink/10 bg-white text-sm font-semibold text-ink transition hover:border-brand-purple/30 hover:shadow-card disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:shadow-none"
      >
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
          <path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2-1.9 3.2-4.7 3.2-8Z" />
          <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.8 0-5.2-1.9-6.1-4.5H2.2v2.8A11 11 0 0 0 12 23Z" />
          <path fill="#FBBC05" d="M5.9 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.2a11 11 0 0 0 0 9.8l3.7-2.8Z" />
          <path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.1 1.6l3.1-3.1A11 11 0 0 0 2.2 7.1l3.7 2.8C6.8 7.3 9.2 5.4 12 5.4Z" />
        </svg>
        {pending ? "Opening Google…" : label}
      </button>
      {!enabled ? (
        <p id="google-note" className="mt-2 text-center text-xs text-ink-soft">
          Google sign-in requires configuration by the site owner.
        </p>
      ) : null}
      {state.message ? (
        <p role="alert" className="mt-2 text-center text-sm text-danger">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

export function OrDivider({ text = "or continue with email" }: { text?: string }) {
  return (
    <div className="my-6 flex items-center gap-3 text-xs text-ink-soft">
      <span className="h-px flex-1 bg-ink/10" />
      {text}
      <span className="h-px flex-1 bg-ink/10" />
    </div>
  );
}

/** Shown on auth pages when Supabase keys are missing. */
export function SetupNotice() {
  if (isSupabaseConfigured) return null;
  return (
    <div role="note" className="mb-5 flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
      <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">Sign-in is not configured yet</p>
        <p className="mt-1 text-amber-800">
          Add your Supabase project keys to <code className="rounded bg-amber-100 px-1">.env.local</code> and restart. Step-by-step guide:{" "}
          <code className="rounded bg-amber-100 px-1">SETUP-PHASE-3.md</code>.
        </p>
      </div>
    </div>
  );
}

export function FormMessage({ tone, children }: { tone: "error" | "success" | "info"; children: ReactNode }) {
  const tones = {
    error: "bg-red-50 text-red-800 ring-red-200",
    success: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    info: "bg-brand-purple/5 text-ink ring-brand-purple/20",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("mb-5 flex gap-2.5 rounded-2xl p-4 text-sm ring-1", tones[tone])}>
      {tone === "success" ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
      <div>{children}</div>
    </div>
  );
}
