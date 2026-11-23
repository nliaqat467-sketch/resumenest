"use client";

import Link from "next/link";
import { Mail, UserRound } from "lucide-react";
import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  resendVerificationAction,
  resetPasswordAction,
} from "@/app/(auth)/actions";
import { FormMessage, GoogleButton, OrDivider, PasswordInput, PasswordStrength, SetupNotice } from "@/components/auth/AuthFields";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select } from "@/components/ui/Input";
import { toast } from "@/components/ui/Toaster";
import { countries } from "@/config/countries";
import { pricingPlans } from "@/config/pricing";
import { getTemplateBySlug } from "@/config/templates";
import { initialActionState } from "@/lib/flash-shared";
import { validateConfirm, validateEmail, validateName, validateNewPassword } from "@/lib/validation";

type Errors = Record<string, string | undefined>;

/**
 * Submit through useActionState without React's automatic form reset,
 * so users keep what they typed when the server returns an error.
 */
function submitWith(dispatch: (data: FormData) => void, validate?: (data: FormData) => boolean) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (validate && !validate(data)) return;
    startTransition(() => dispatch(data));
  };
}

/* ================================================================== */
/* Login                                                              */
/* ================================================================== */
export function LoginForm({ next, reason }: { next?: string; reason?: string }) {
  const [state, action, pending] = useActionState(loginAction, initialActionState);
  const [errors, setErrors] = useState<Errors>({});
  const shown = { ...errors, ...state.fieldErrors };

  return (
    <div>
      <SetupNotice />
      {reason === "setup" ? null : next && next !== "/dashboard" ? (
        <FormMessage tone="info">Please log in to continue.</FormMessage>
      ) : null}
      {state.message ? (
        <FormMessage tone="error">
          {state.message}
          {state.code === "unverified" ? (
            <>
              {" "}
              <Link href={`/verify-email?email=${encodeURIComponent(state.values?.email ?? "")}`} className="font-semibold underline">
                Resend verification email
              </Link>
            </>
          ) : null}
        </FormMessage>
      ) : null}

      <GoogleButton next={next} />
      <OrDivider />

      <form
        noValidate
        className="space-y-4"
        onSubmit={submitWith(action, (data) => {
          const nextErrors: Errors = {
            email: validateEmail(String(data.get("email") ?? "")),
            password: data.get("password") ? undefined : "Please enter your password.",
          };
          setErrors(nextErrors);
          return !Object.values(nextErrors).some(Boolean);
        })}
      >
        <input type="hidden" name="next" value={next ?? "/dashboard"} />
        <Field id="email" label="Email" error={shown.email}>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            defaultValue={state.values?.email}
            invalid={Boolean(shown.email)}
            icon={<Mail className="size-5" />}
          />
        </Field>
        <PasswordInput id="password" label="Password" autoComplete="current-password" placeholder="Your password" error={shown.password} />
        <div className="flex items-center justify-between gap-3">
          <Checkbox name="remember" defaultChecked label="Remember me" className="min-h-10 items-center" />
          <Link href="/forgot-password" className="inline-flex min-h-10 items-center text-sm font-semibold text-brand-purple hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {pending ? "Logging in…" : "Log In"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        New here?{" "}
        <Link href="/register" className="font-semibold text-brand-purple hover:underline">
          Create a free account
        </Link>
      </p>
    </div>
  );
}

/* ================================================================== */
/* Register                                                           */
/* ================================================================== */
export function RegisterForm({ templateSlug, planId }: { templateSlug?: string; planId?: string }) {
  const [state, action, pending] = useActionState(registerAction, initialActionState);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const shown = { ...errors, ...state.fieldErrors };
  const template = getTemplateBySlug(templateSlug);
  const plan = pricingPlans.find((item) => item.id === planId);

  useEffect(() => {
    if (state.code === "duplicate") toast.error("This email is already registered.");
  }, [state]);

  return (
    <div>
      <SetupNotice />
      {template || plan ? (
        <div className="mb-5 flex flex-wrap gap-2">
          {template ? (
            <span className="rounded-full bg-brand-purple/10 px-3 py-1 text-xs font-semibold text-brand-purple">Template: {template.name} · saved after sign-up</span>
          ) : null}
          {plan ? <span className="rounded-full bg-brand-pink/10 px-3 py-1 text-xs font-semibold text-brand-pink">Plan: {plan.name}</span> : null}
        </div>
      ) : null}
      {state.message ? (
        <FormMessage tone="error">
          {state.message}
          {state.code === "duplicate" ? (
            <span className="mt-1 block">
              <Link href="/login" className="font-semibold underline">
                Log in
              </Link>{" "}
              ·{" "}
              <Link href="/forgot-password" className="font-semibold underline">
                Reset password
              </Link>
            </span>
          ) : null}
        </FormMessage>
      ) : null}

      <GoogleButton next="/onboarding" label="Sign up with Google" />
      <OrDivider text="or sign up with email" />

      <form
        noValidate
        className="space-y-4"
        onSubmit={submitWith(action, (data) => {
          const text = (key: string) => String(data.get(key) ?? "");
          const nextErrors: Errors = {
            fullName: validateName(text("fullName")),
            email: validateEmail(text("email")),
            password: validateNewPassword(text("password")),
            confirmPassword: validateConfirm(text("password"), text("confirmPassword")),
            country: text("country") ? undefined : "Please choose your country.",
            terms: data.get("terms") === "on" ? undefined : "Please accept the terms to continue.",
          };
          setErrors(nextErrors);
          const valid = !Object.values(nextErrors).some(Boolean);
          if (!valid) toast.error("Please fix the highlighted fields.");
          return valid;
        })}
      >
        {template ? <input type="hidden" name="template" value={template.slug} /> : null}
        <Field id="fullName" label="Full name" error={shown.fullName}>
          <Input id="fullName" name="fullName" autoComplete="name" placeholder="Ayesha Khan" defaultValue={state.values?.fullName} invalid={Boolean(shown.fullName)} icon={<UserRound className="size-5" />} />
        </Field>
        <Field id="email" label="Email address" error={shown.email}>
          <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" defaultValue={state.values?.email} invalid={Boolean(shown.email)} icon={<Mail className="size-5" />} />
        </Field>
        <div>
          <PasswordInput id="password" label="Password" autoComplete="new-password" placeholder="Create a strong password" value={password} onChange={setPassword} error={shown.password} />
          <PasswordStrength password={password} />
        </div>
        <PasswordInput id="confirmPassword" label="Confirm password" autoComplete="new-password" placeholder="Type it again" error={shown.confirmPassword} />
        <Field id="country" label="Country" error={shown.country}>
          <Select id="country" name="country" defaultValue={state.values?.country ?? ""} aria-invalid={Boolean(shown.country) || undefined}>
            <option value="" disabled>
              Select your country
            </option>
            {countries.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </Select>
        </Field>
        <div>
          <Checkbox
            name="terms"
            aria-invalid={Boolean(shown.terms) || undefined}
            label={
              <>
                I agree to the{" "}
                <Link href="/terms" className="font-semibold text-brand-purple hover:underline">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="font-semibold text-brand-purple hover:underline">
                  Privacy Policy
                </Link>
                .
              </>
            }
          />
          {shown.terms ? <p className="mt-1 text-sm text-danger">{shown.terms}</p> : null}
        </div>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {pending ? "Creating your account…" : "Create My Account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-purple hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

/* ================================================================== */
/* Forgot password                                                    */
/* ================================================================== */
export function ForgotPasswordForm({ expired }: { expired?: boolean }) {
  const [state, action, pending] = useActionState(forgotPasswordAction, initialActionState);
  const [error, setError] = useState<string>();

  return (
    <div>
      <SetupNotice />
      {expired && !state.ok ? <FormMessage tone="error">That reset link has expired or was already used. Request a new one below.</FormMessage> : null}
      {state.ok ? <FormMessage tone="success">{state.message}</FormMessage> : state.message ? <FormMessage tone="error">{state.message}</FormMessage> : null}
      <form
        noValidate
        className="space-y-4"
        onSubmit={submitWith(action, (data) => {
          const message = validateEmail(String(data.get("email") ?? ""));
          setError(message);
          return !message;
        })}
      >
        <Field id="email" label="Email" error={error ?? state.fieldErrors?.email}>
          <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" defaultValue={state.values?.email} invalid={Boolean(error ?? state.fieldErrors?.email)} icon={<Mail className="size-5" />} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {pending ? "Sending…" : state.ok ? "Send Again" : "Send Reset Link"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-soft">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-brand-purple hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  );
}

/* ================================================================== */
/* Reset password                                                     */
/* ================================================================== */
export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(resetPasswordAction, initialActionState);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const shown = { ...errors, ...state.fieldErrors };

  return (
    <div>
      <SetupNotice />
      {state.message ? (
        <FormMessage tone="error">
          {state.message}
          {state.code === "expired" ? (
            <>
              {" "}
              <Link href="/forgot-password" className="font-semibold underline">
                Request a new link
              </Link>
            </>
          ) : null}
        </FormMessage>
      ) : null}
      <form
        noValidate
        className="space-y-4"
        onSubmit={submitWith(action, (data) => {
          const nextErrors: Errors = {
            password: validateNewPassword(String(data.get("password") ?? "")),
            confirmPassword: validateConfirm(String(data.get("password") ?? ""), String(data.get("confirmPassword") ?? "")),
          };
          setErrors(nextErrors);
          return !Object.values(nextErrors).some(Boolean);
        })}
      >
        <div>
          <PasswordInput id="password" label="New password" autoComplete="new-password" value={password} onChange={setPassword} error={shown.password} />
          <PasswordStrength password={password} />
        </div>
        <PasswordInput id="confirmPassword" label="Confirm new password" autoComplete="new-password" error={shown.confirmPassword} />
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {pending ? "Saving…" : "Save New Password"}
        </Button>
      </form>
    </div>
  );
}

/* ================================================================== */
/* Resend verification                                                */
/* ================================================================== */
export function ResendVerificationForm({ email }: { email?: string }) {
  const [state, action, pending] = useActionState(resendVerificationAction, initialActionState);
  return (
    <form onSubmit={submitWith(action)} noValidate className="space-y-3">
      {state.ok ? <FormMessage tone="success">{state.message}</FormMessage> : state.message ? <FormMessage tone="error">{state.message}</FormMessage> : null}
      <Field id="resend-email" label="Email address" error={state.fieldErrors?.email}>
        <Input id="resend-email" name="email" type="email" inputMode="email" autoComplete="email" defaultValue={state.values?.email ?? email} placeholder="you@example.com" icon={<Mail className="size-5" />} />
      </Field>
      <Button type="submit" variant="secondary" className="w-full" loading={pending}>
        {pending ? "Sending…" : "Resend Verification Email"}
      </Button>
    </form>
  );
}
