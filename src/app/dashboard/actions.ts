"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { countries, currencies, languages } from "@/config/countries";
import { resumeTemplates } from "@/config/templates";
import { logActivity } from "@/lib/activity";
import { friendlyAuthError } from "@/lib/auth/errors";
import { setFlash } from "@/lib/flash";
import type { ActionState } from "@/lib/flash-shared";
import { LIMITS, rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { siteOrigin } from "@/lib/request";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { REMEMBER_COOKIE, SETUP_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import { createStatelessSupabaseClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { formText, validateConfirm, validateEmail, validateName, validateNewPassword } from "@/lib/validation";
import type { LanguageCode, ThemePreference } from "@/types/database";

/** Every action starts here: verified user + a client that runs under RLS. */
async function authed() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");
  return { supabase, user };
}

const setupError: ActionState = { ok: false, message: SETUP_MESSAGE };

/* ------------------------------------------------------------------ */
/* Personal information                                               */
/* ------------------------------------------------------------------ */
export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx) return setupError;
  const fullName = formText(formData, "fullName").trim();
  const country = formText(formData, "country");
  const fieldErrors = {
    fullName: validateName(fullName),
    country: country && !countries.includes(country) ? "Please choose a country from the list." : undefined,
  };
  if (Object.values(fieldErrors).some(Boolean)) return { ok: false, fieldErrors };

  const limit = rateLimit(`profile:${ctx.user.id}`, LIMITS.profile.limit, LIMITS.profile.windowMs);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) };

  const { error } = await ctx.supabase.from("profiles").update({ full_name: fullName, country: country || null }).eq("id", ctx.user.id);
  if (error) return { ok: false, message: "We couldn't save your profile. Please try again." };
  await ctx.supabase.auth.updateUser({ data: { full_name: fullName, country } });
  await logActivity(ctx.supabase, ctx.user.id, "profile_updated", "Updated personal information.");
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Profile saved." };
}

/* ------------------------------------------------------------------ */
/* Profile picture (Supabase Storage, own folder only)                */
/* ------------------------------------------------------------------ */
const AVATAR_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function uploadAvatarAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx) return setupError;
  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Please choose an image." };
  if (!AVATAR_TYPES[file.type]) return { ok: false, message: "Please use a JPG, PNG or WebP image." };
  if (file.size > 2 * 1024 * 1024) return { ok: false, message: "Image is larger than 2 MB." };

  const limit = rateLimit(`avatar:${ctx.user.id}`, LIMITS.avatar.limit, LIMITS.avatar.windowMs);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) };

  const path = `${ctx.user.id}/avatar-${Date.now()}.${AVATAR_TYPES[file.type]}`;
  const storage = ctx.supabase.storage.from("avatars");
  const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false, cacheControl: "3600" });
  if (error) return { ok: false, message: "Upload failed. Please try again." };

  // Remove older pictures from the user's folder.
  const { data: existing } = await storage.list(ctx.user.id);
  const old = (existing ?? []).map((item) => `${ctx.user.id}/${item.name}`).filter((name) => name !== path);
  if (old.length) await storage.remove(old);

  const { data } = storage.getPublicUrl(path);
  await ctx.supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", ctx.user.id);
  await logActivity(ctx.supabase, ctx.user.id, "avatar_updated", "Updated profile picture.");
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Profile picture updated." };
}

export async function removeAvatarAction(): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx) return setupError;
  const storage = ctx.supabase.storage.from("avatars");
  const { data: existing } = await storage.list(ctx.user.id);
  if (existing?.length) await storage.remove(existing.map((item) => `${ctx.user.id}/${item.name}`));
  await ctx.supabase.from("profiles").update({ avatar_url: null }).eq("id", ctx.user.id);
  await logActivity(ctx.supabase, ctx.user.id, "avatar_updated", "Removed profile picture.");
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Profile picture removed." };
}

/* ------------------------------------------------------------------ */
/* Email change (Supabase sends confirmation links)                   */
/* ------------------------------------------------------------------ */
export async function requestEmailChangeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx) return setupError;
  const email = formText(formData, "newEmail").trim().toLowerCase();
  const emailError = validateEmail(email);
  if (emailError) return { ok: false, fieldErrors: { newEmail: emailError } };
  if (email === ctx.user.email?.toLowerCase()) return { ok: false, fieldErrors: { newEmail: "That's already your email address." } };

  const limit = rateLimit(`email-change:${ctx.user.id}`, 3, 60 * 60_000);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) };

  const origin = await siteOrigin();
  const { error } = await ctx.supabase.auth.updateUser({ email }, { emailRedirectTo: `${origin}/auth/confirm?next=/dashboard/settings` });
  if (error) return { ok: false, message: friendlyAuthError(error, "We couldn't start the email change. Please try again.") };
  await logActivity(ctx.supabase, ctx.user.id, "email_change_requested", "Requested an email address change.");
  return { ok: true, message: `Check ${email} (and your current inbox) for confirmation links. The change applies after you confirm.` };
}

/* ------------------------------------------------------------------ */
/* Password                                                           */
/* ------------------------------------------------------------------ */
export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx) return setupError;
  const current = formText(formData, "currentPassword");
  const password = formText(formData, "newPassword");
  const confirm = formText(formData, "confirmNewPassword");
  const fieldErrors = {
    currentPassword: current ? undefined : "Please enter your current password.",
    newPassword: validateNewPassword(password) ?? (password && password === current ? "Choose a password different from your current one." : undefined),
    confirmNewPassword: validateConfirm(password, confirm),
  };
  if (Object.values(fieldErrors).some(Boolean)) return { ok: false, fieldErrors };

  const limit = rateLimit(`password:${ctx.user.id}`, LIMITS.changePassword.limit, LIMITS.changePassword.windowMs);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) };

  // Re-check the current password without touching the active session.
  const verifier = createStatelessSupabaseClient();
  const { error: verifyError } = await verifier.auth.signInWithPassword({ email: ctx.user.email ?? "", password: current });
  if (verifyError) return { ok: false, fieldErrors: { currentPassword: "Current password is incorrect." } };
  await verifier.auth.signOut();

  const { error } = await ctx.supabase.auth.updateUser({ password });
  if (error) return { ok: false, message: friendlyAuthError(error, "We couldn't change your password. Please try again.") };
  await logActivity(ctx.supabase, ctx.user.id, "password_changed", "Changed password from account settings.");
  return { ok: true, message: "Password changed successfully." };
}

export async function sendPasswordResetEmailAction(): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx) return setupError;
  const limit = rateLimit(`reset-self:${ctx.user.id}`, 3, 60 * 60_000);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) };
  const origin = await siteOrigin();
  await ctx.supabase.auth.resetPasswordForEmail(ctx.user.email ?? "", { redirectTo: `${origin}/auth/confirm?next=/reset-password` });
  return { ok: true, message: `We've sent a password reset link to ${ctx.user.email}.` };
}

/* ------------------------------------------------------------------ */
/* Preferences                                                        */
/* ------------------------------------------------------------------ */
export async function updatePreferencesAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx) return setupError;
  const language = formText(formData, "language");
  const theme = formText(formData, "theme");
  const currency = formText(formData, "currency");
  if (!languages.some((item) => item.code === language)) return { ok: false, message: "Please choose a supported language." };
  if (!["light", "dark", "system"].includes(theme)) return { ok: false, message: "Please choose a theme." };
  if (!(currencies as readonly string[]).includes(currency)) return { ok: false, message: "Please choose a supported currency." };

  const { error } = await ctx.supabase
    .from("user_preferences")
    .update({ preferred_language: language as LanguageCode, preferred_theme: theme as ThemePreference, preferred_currency: currency })
    .eq("user_id", ctx.user.id);
  if (error) return { ok: false, message: "We couldn't save your preferences." };
  await logActivity(ctx.supabase, ctx.user.id, "preferences_updated", `Preferences: ${language.toUpperCase()}, ${theme} theme, ${currency}.`);
  revalidatePath("/dashboard/settings");
  return { ok: true, message: "Preferences saved." };
}

/* ------------------------------------------------------------------ */
/* Saved templates                                                    */
/* ------------------------------------------------------------------ */
export async function toggleSavedTemplateAction(slug: string, save: boolean): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx) return setupError;
  const template = resumeTemplates.find((item) => item.slug === slug);
  if (!template) return { ok: false, message: "Unknown template." };

  if (save) {
    const { error } = await ctx.supabase.from("saved_templates").insert({ user_id: ctx.user.id, template_slug: slug });
    if (error && error.code !== "23505") return { ok: false, message: "Couldn't save the template." };
    await logActivity(ctx.supabase, ctx.user.id, "template_saved", `Saved the ${template.name} template.`);
  } else {
    await ctx.supabase.from("saved_templates").delete().eq("user_id", ctx.user.id).eq("template_slug", slug);
    await logActivity(ctx.supabase, ctx.user.id, "template_removed", `Removed ${template.name} from saved templates.`);
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: save ? `${template.name} saved.` : `${template.name} removed.` };
}

/* ------------------------------------------------------------------ */
/* Delete account — confirmation phrase + password, then service role  */
/* ------------------------------------------------------------------ */
export async function deleteAccountAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx) return setupError;
  if (formText(formData, "confirmation") !== "DELETE") return { ok: false, fieldErrors: { confirmation: 'Type DELETE in capital letters to confirm.' } };

  const limit = rateLimit(`delete:${ctx.user.id}`, LIMITS.deleteAccount.limit, LIMITS.deleteAccount.windowMs);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) };

  const providers = (ctx.user.app_metadata?.providers as string[] | undefined) ?? [];
  if (providers.includes("email")) {
    const password = formText(formData, "password");
    if (!password) return { ok: false, fieldErrors: { password: "Enter your password to confirm." } };
    const verifier = createStatelessSupabaseClient();
    const { error } = await verifier.auth.signInWithPassword({ email: ctx.user.email ?? "", password });
    if (error) return { ok: false, fieldErrors: { password: "Password is incorrect." } };
    await verifier.auth.signOut();
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return { ok: false, message: "Account deletion isn't available yet: the server is missing SUPABASE_SERVICE_ROLE_KEY. Nothing was deleted." };
  }

  // Remove stored files, then the auth user (all database rows cascade).
  const { data: files } = await admin.storage.from("avatars").list(ctx.user.id);
  if (files?.length) await admin.storage.from("avatars").remove(files.map((file) => `${ctx.user.id}/${file.name}`));
  // CV photos live in one folder per CV: resume-photos/<user>/<cv>/<file>
  const cvPhotos = admin.storage.from("resume-photos");
  const { data: cvFolders } = await cvPhotos.list(ctx.user.id);
  for (const folder of (cvFolders ?? []) as { name: string }[]) {
    const { data: inner } = await cvPhotos.list(`${ctx.user.id}/${folder.name}`);
    if (inner?.length) await cvPhotos.remove(inner.map((file: { name: string }) => `${ctx.user.id}/${folder.name}/${file.name}`));
  }
  const { error } = await admin.auth.admin.deleteUser(ctx.user.id);
  if (error) return { ok: false, message: "We couldn't delete your account. Nothing was deleted. Please try again or contact support." };

  await ctx.supabase.auth.signOut();
  (await cookies()).delete(REMEMBER_COOKIE);
  await setFlash({ type: "info", message: "Your account and data have been permanently deleted." });
  redirect("/");
}
