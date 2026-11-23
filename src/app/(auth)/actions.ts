"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { friendlyAuthError } from "@/lib/auth/errors";
import { publicEnv } from "@/lib/env";
import { setFlash } from "@/lib/flash";
import type { ActionState } from "@/lib/flash-shared";
import { LIMITS, rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { clientIp, siteOrigin } from "@/lib/request";
import { REMEMBER_COOKIE, SETUP_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { countries } from "@/config/countries";
import { getTemplateBySlug } from "@/config/templates";
import {
  formText,
  safeNextPath,
  validateConfirm,
  validateEmail,
  validateName,
  validateNewPassword,
} from "@/lib/validation";

const notConfigured: ActionState = { ok: false, message: SETUP_MESSAGE, code: "setup" };

/* ------------------------------------------------------------------ */
/* Register                                                           */
/* ------------------------------------------------------------------ */
export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const fullName = formText(formData, "fullName").trim();
  const email = formText(formData, "email").trim().toLowerCase();
  const password = formText(formData, "password");
  const confirmPassword = formText(formData, "confirmPassword");
  const country = formText(formData, "country");
  const terms = formData.get("terms") === "on";
  const pendingTemplate = getTemplateBySlug(formText(formData, "template"))?.slug ?? null;
  const values = { fullName, email, country };

  const fieldErrors = {
    fullName: validateName(fullName),
    email: validateEmail(email),
    password: validateNewPassword(password),
    confirmPassword: validateConfirm(password, confirmPassword),
    country: country && !countries.includes(country) ? "Please choose a country from the list." : !country ? "Please choose your country." : undefined,
    terms: terms ? undefined : "Please accept the terms to continue.",
  };
  if (Object.values(fieldErrors).some(Boolean)) return { ok: false, fieldErrors, values };
  if (!isSupabaseConfigured) return { ...notConfigured, values };

  const limit = rateLimit(`register:${await clientIp()}`, LIMITS.register.limit, LIMITS.register.windowMs);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds), values };

  const supabase = await createSupabaseServerClient();
  const origin = await siteOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=/onboarding`,
      // pending_template: the template chosen before sign-up, offered again after onboarding.
      data: { full_name: fullName, country, pending_template: pendingTemplate },
    },
  });

  if (error) return { ok: false, message: friendlyAuthError(error), values };

  // When email confirmation is on, Supabase hides duplicates by returning a user with no identities.
  if (data.user && (data.user.identities?.length ?? 0) === 0) {
    return {
      ok: false,
      code: "duplicate",
      fieldErrors: { email: "An account with this email already exists." },
      message: "An account with this email already exists. Try logging in or resetting your password.",
      values,
    };
  }

  if (data.session) {
    await setFlash({ type: "success", message: "Your account is ready. Let's set things up!" });
    redirect("/onboarding");
  }
  redirect(`/verify-email?email=${encodeURIComponent(email)}`);
}

/* ------------------------------------------------------------------ */
/* Login                                                              */
/* ------------------------------------------------------------------ */
export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = formText(formData, "email").trim().toLowerCase();
  const password = formText(formData, "password");
  const remember = formData.get("remember") === "on";
  const next = safeNextPath(formText(formData, "next"));
  const values = { email };

  const fieldErrors = {
    email: validateEmail(email),
    password: password ? undefined : "Please enter your password.",
  };
  if (Object.values(fieldErrors).some(Boolean)) return { ok: false, fieldErrors, values };
  if (!isSupabaseConfigured) return { ...notConfigured, values };

  const ip = await clientIp();
  const limit = rateLimit(`login:${ip}:${email}`, LIMITS.login.limit, LIMITS.login.windowMs);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds), values };

  // Set "remember me" first so the auth cookies are written with the right lifetime.
  const cookieStore = await cookies();
  cookieStore.set(REMEMBER_COOKIE, remember ? "1" : "0", {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    ...(remember ? { maxAge: 60 * 60 * 24 * 365 } : {}),
  });

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const isUnverified = error.code === "email_not_confirmed" || /not confirmed/i.test(error.message);
    return { ok: false, message: friendlyAuthError(error), code: isUnverified ? "unverified" : "invalid", values };
  }

  await logActivity(supabase, data.user.id, "signed_in", "Signed in with email and password.");
  await setFlash({ type: "success", message: "Welcome back!" });
  redirect(next);
}

/* ------------------------------------------------------------------ */
/* Logout                                                             */
/* ------------------------------------------------------------------ */
export async function logoutAction(): Promise<void> {
  if (isSupabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  const cookieStore = await cookies();
  cookieStore.delete(REMEMBER_COOKIE);
  await setFlash({ type: "info", message: "You've been logged out." });
  redirect("/login");
}

/* ------------------------------------------------------------------ */
/* Forgot password — same answer whether or not the email exists      */
/* ------------------------------------------------------------------ */
export async function forgotPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = formText(formData, "email").trim().toLowerCase();
  const emailError = validateEmail(email);
  if (emailError) return { ok: false, fieldErrors: { email: emailError }, values: { email } };
  if (!isSupabaseConfigured) return { ...notConfigured, values: { email } };

  const limit = rateLimit(`reset:${await clientIp()}`, LIMITS.passwordReset.limit, LIMITS.passwordReset.windowMs);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds), values: { email } };

  const supabase = await createSupabaseServerClient();
  const origin = await siteOrigin();
  // The result is intentionally ignored so the response never reveals whether an account exists.
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/confirm?next=/reset-password` });

  return {
    ok: true,
    message: "If an account exists for that email, we've sent a link to reset your password. Check your inbox and spam folder.",
    values: { email },
  };
}

/* ------------------------------------------------------------------ */
/* Reset password (user arrives signed in via the emailed link)        */
/* ------------------------------------------------------------------ */
export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const password = formText(formData, "password");
  const confirmPassword = formText(formData, "confirmPassword");
  const fieldErrors = { password: validateNewPassword(password), confirmPassword: validateConfirm(password, confirmPassword) };
  if (Object.values(fieldErrors).some(Boolean)) return { ok: false, fieldErrors };
  if (!isSupabaseConfigured) return notConfigured;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: "expired", message: "Your reset link has expired or was already used. Please request a new one." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { ok: false, message: friendlyAuthError(error, "We couldn't update your password. Please try again.") };

  await logActivity(supabase, user.id, "password_changed", "Password was reset using an email link.");
  await setFlash({ type: "success", message: "Your password has been updated." });
  redirect("/dashboard");
}

/* ------------------------------------------------------------------ */
/* Resend verification email                                          */
/* ------------------------------------------------------------------ */
export async function resendVerificationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = formText(formData, "email").trim().toLowerCase();
  const emailError = validateEmail(email);
  if (emailError) return { ok: false, fieldErrors: { email: emailError }, values: { email } };
  if (!isSupabaseConfigured) return { ...notConfigured, values: { email } };

  const limit = rateLimit(`resend:${await clientIp()}`, LIMITS.resendVerification.limit, LIMITS.resendVerification.windowMs);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds), values: { email } };

  const supabase = await createSupabaseServerClient();
  const origin = await siteOrigin();
  const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${origin}/auth/confirm?next=/onboarding` } });
  if (error && (error.status === 429 || error.code?.startsWith("over_"))) {
    return { ok: false, message: friendlyAuthError(error), values: { email } };
  }
  return { ok: true, message: "If this email is waiting for verification, a new link is on its way.", values: { email } };
}

/* ------------------------------------------------------------------ */
/* Google sign-in / sign-up                                           */
/* ------------------------------------------------------------------ */
export async function googleSignInAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return notConfigured;
  if (!publicEnv.googleAuthEnabled) {
    return { ok: false, message: "Google sign-in needs to be configured first (see SETUP-PHASE-3.md)." };
  }
  const next = safeNextPath(formText(formData, "next"));
  const supabase = await createSupabaseServerClient();
  const origin = await siteOrigin();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) return { ok: false, message: friendlyAuthError(error, "Google sign-in is not available right now.") };
  redirect(data.url);
}
