"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertAdmin } from "@/lib/admin/auth";
import { logActivity } from "@/lib/activity";
import { safeNextPath } from "@/lib/validation";
import { friendlyAuthError } from "@/lib/auth/errors";
import { invalidateRuntime } from "@/lib/platform/load";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { SETUP_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AdminActionResult, AdminPlanRow, AdminRole } from "@/types/admin";
import type { PlatformSettings } from "@/types/platform";

/**
 * Admin actions. Each one:
 *   1. checks the admin role on the server (assertAdmin → public.admin_role()),
 *   2. calls a database function that checks the role AGAIN and writes the audit log,
 *   3. validates every value it receives (nothing from the browser is trusted).
 * Operations on login accounts (ban, delete) use the service-role key on the server only.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DENIED: AdminActionResult<never> = { ok: false, message: "You don't have permission to do this." };

const dbErrors: Record<string, string> = {
  not_authorized: "You don't have permission to do this.",
  cannot_change_self: "You can't change your own account here.",
  last_super_admin: "There must always be at least one super admin.",
  user_not_found: "That user no longer exists.",
  plan_not_found: "That plan doesn't exist.",
  base_plan_locked: "The Free, Premium and Pro plans can't change tier or be switched off.",
  free_plan_must_be_free: "The Free plan must stay at $0.",
  invalid_slug: "Use lowercase letters, numbers and dashes for the ID (2–40 characters).",
  unknown_layout: "Choose an existing layout for the new template.",
  category_in_use: "Move or delete the templates in this category first.",
  invalid_status: "Invalid status.",
  invalid_role: "Invalid role.",
};
function friendly(error: { message?: string; code?: string } | null, fallback = "Something went wrong. Please try again."): string {
  if (!error) return fallback;
  const key = Object.keys(dbErrors).find((k) => (error.message ?? "").includes(k));
  if (key) return dbErrors[key];
  if (error.code === "23505") return "That ID is already used.";
  if (error.code === "23514" || error.code === "22P02" || error.code === "23503") return "Some values aren't valid. Please check the form.";
  return fallback;
}

async function db() {
  return createSupabaseServerClient();
}

const refreshAll = () => {
  invalidateRuntime();
  revalidatePath("/", "layout");
};

/* ------------------------------------------------------------------ */
/* Admin login (separate page; same accounts, admin role required)    */
/* ------------------------------------------------------------------ */
export interface AdminLoginState {
  ok: boolean;
  message?: string;
  values?: { email: string };
}

export async function adminLoginAction(_prev: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 320);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  const next = safeNextPath(String(formData.get("next") ?? ""), "/admin");
  if (!isSupabaseConfigured) return { ok: false, message: SETUP_MESSAGE, values: { email } };
  if (!email || !password) return { ok: false, message: "Enter your email and password.", values: { email } };
  const limited = rateLimit(`admin-login:${email}`, 5, 15 * 60_000);
  if (!limited.ok) return { ok: false, message: rateLimitMessage(limited.retryAfterSeconds), values: { email } };

  const supabase = await db();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { ok: false, message: friendlyAuthError(error, "Incorrect email or password."), values: { email } };

  const { data: role } = await supabase.rpc("admin_role");
  if (role !== "support" && role !== "admin" && role !== "super_admin") {
    // Not an admin: end the session started above and give a plain refusal.
    await supabase.auth.signOut();
    return { ok: false, message: "This account doesn't have admin access.", values: { email } };
  }
  const { data: profile } = await supabase.from("profiles").select("account_status").eq("id", data.user.id).maybeSingle();
  if (profile?.account_status === "suspended") {
    await supabase.auth.signOut();
    return { ok: false, message: "This account is suspended.", values: { email } };
  }
  await supabase.rpc("admin_log", { p_action: "admin.login", p_target_type: "admin", p_target_id: data.user.id, p_details: {} });
  await logActivity(supabase, data.user.id, "signed_in", "Signed in to the admin panel.");
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function adminLogoutAction(): Promise<void> {
  const supabase = await db();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

/* ------------------------------------------------------------------ */
/* Users                                                              */
/* ------------------------------------------------------------------ */
export async function setAccountStatusAction(userId: string, status: "active" | "suspended", reason = ""): Promise<AdminActionResult> {
  const admin = await assertAdmin("admin");
  if (!admin) return DENIED;
  if (!UUID.test(userId) || !["active", "suspended"].includes(status)) return { ok: false, message: "Invalid request." };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_set_account_status", { p_user: userId, p_status: status, p_reason: reason.trim().slice(0, 300) || null });
  if (error) return { ok: false, message: friendly(error) };

  // Also block / allow sign-in on the login system itself.
  const service = createSupabaseAdminClient();
  let note = "";
  if (service) {
    const { error: banError } = await service.auth.admin.updateUserById(userId, { ban_duration: status === "suspended" ? "876000h" : "none" } as never);
    if (banError) note = " (Login block couldn't be updated; the app still blocks this account.)";
  } else {
    note = " (Add SUPABASE_SERVICE_ROLE_KEY to also block sign-in; the app already blocks this account.)";
  }
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true, message: (status === "suspended" ? "Account suspended." : "Account reactivated.") + note };
}

export async function setRoleAction(userId: string, role: AdminRole | null): Promise<AdminActionResult> {
  const admin = await assertAdmin("super_admin");
  if (!admin) return DENIED;
  if (!UUID.test(userId) || (role !== null && !["support", "admin", "super_admin"].includes(role))) return { ok: false, message: "Invalid request." };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_set_role", { p_user: userId, p_role: role });
  if (error) return { ok: false, message: friendly(error) };
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users");
  return { ok: true, message: role ? "Role updated." : "Admin access removed." };
}

export async function updateSubscriptionAction(input: { userId: string; plan: string; status: string; interval: string; periodEnd?: string | null }): Promise<AdminActionResult> {
  const admin = await assertAdmin("admin");
  if (!admin) return DENIED;
  if (!UUID.test(input.userId)) return { ok: false, message: "Invalid user." };
  const periodEnd = input.periodEnd && !Number.isNaN(Date.parse(input.periodEnd)) ? new Date(input.periodEnd).toISOString() : null;
  const supabase = await db();
  const { error } = await supabase.rpc("admin_update_subscription", {
    p_user: input.userId,
    p_plan: String(input.plan).slice(0, 40),
    p_status: String(input.status),
    p_interval: input.interval === "yearly" ? "yearly" : "monthly",
    p_period_end: periodEnd,
  });
  if (error) return { ok: false, message: friendly(error) };
  revalidatePath(`/admin/users/${input.userId}`);
  revalidatePath("/admin/subscriptions");
  return { ok: true, message: "Subscription updated. (No payment was taken or refunded.)" };
}

/** Permanently delete a user (super admin). Requires typing their email. Admin accounts must lose their role first. */
export async function deleteUserAction(userId: string, confirmEmail: string): Promise<AdminActionResult> {
  const admin = await assertAdmin("super_admin");
  if (!admin) return DENIED;
  if (!UUID.test(userId)) return { ok: false, message: "Invalid user." };
  if (userId === admin.id) return { ok: false, message: "You can't delete your own account here." };
  const supabase = await db();
  const { data: detail } = await supabase.rpc("admin_user_detail" as never, { p_user: userId } as never);
  const target = detail as { email?: string; role?: string | null } | null;
  if (!target?.email) return { ok: false, message: "That user no longer exists." };
  if (target.role) return { ok: false, message: "Remove this person's admin role before deleting the account." };
  if (confirmEmail.trim().toLowerCase() !== target.email.toLowerCase()) return { ok: false, message: "Type the user's email exactly to confirm." };
  const service = createSupabaseAdminClient();
  if (!service) return { ok: false, message: "Deleting accounts needs SUPABASE_SERVICE_ROLE_KEY on the server." };

  // Log first (the log keeps the email; the user's own rows are removed by ON DELETE CASCADE).
  await supabase.rpc("admin_log", { p_action: "user.delete", p_target_type: "user", p_target_id: userId, p_details: { email: target.email } });
  for (const bucket of ["avatars", "resume-photos"] as const) {
    const store = service.storage.from(bucket);
    const { data: top } = await store.list(userId);
    for (const entry of (top ?? []) as { name: string }[]) {
      const { data: inner } = await store.list(`${userId}/${entry.name}`);
      if (inner?.length) await store.remove(inner.map((f: { name: string }) => `${userId}/${entry.name}/${f.name}`));
    }
    if (top?.length) await store.remove(top.map((f: { name: string }) => `${userId}/${f.name}`));
  }
  const { error } = await service.auth.admin.deleteUser(userId);
  if (error) return { ok: false, message: "The account couldn't be deleted. Please try again." };
  revalidatePath("/admin/users");
  return { ok: true, message: "Account permanently deleted." };
}

/* ------------------------------------------------------------------ */
/* Plans & pricing (super admin)                                      */
/* ------------------------------------------------------------------ */
const money = (v: unknown) => {
  const n = Math.round(Number(v) * 100) / 100;
  return Number.isFinite(n) && n >= 0 && n <= 100000 ? n : null;
};
const optionalLimit = (v: unknown) => (v === null || v === "" || v === undefined ? null : Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100000 ? Number(v) : NaN);

export async function savePlanAction(input: Partial<AdminPlanRow>): Promise<AdminActionResult<{ id: string }>> {
  const admin = await assertAdmin("super_admin");
  if (!admin) return DENIED;
  const id = String(input.id ?? "").trim().toLowerCase();
  const name = String(input.name ?? "").trim().slice(0, 40);
  const tier = String(input.tier ?? "");
  const priceMonthly = money(input.price_monthly);
  const priceYearly = money(input.price_yearly);
  const resumeLimit = optionalLimit(input.resume_limit);
  const pdfLimit = optionalLimit(input.pdf_monthly_limit);
  const pkrMonthly = money(input.price_pkr_monthly ?? 0);
  const pkrYearly = money(input.price_pkr_yearly ?? 0);
  if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(id)) return { ok: false, message: dbErrors.invalid_slug };
  if (!name) return { ok: false, message: "Give the plan a name." };
  if (!["free", "premium", "pro"].includes(tier)) return { ok: false, message: "Choose what the plan unlocks (tier)." };
  if (priceMonthly === null || priceYearly === null || pkrMonthly === null || pkrYearly === null) return { ok: false, message: "Prices must be 0 or more." };
  if (Number.isNaN(resumeLimit) || Number.isNaN(pdfLimit)) return { ok: false, message: "Limits must be whole numbers (leave empty for unlimited)." };
  const features = (Array.isArray(input.features) ? input.features : [])
    .map((f) => String(f).replace(/\s+/g, " ").trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 12);
  const supabase = await db();
  const { error } = await supabase.rpc("admin_upsert_plan", {
    p_plan: {
      id,
      name,
      tagline: String(input.tagline ?? "").trim().slice(0, 120),
      tier,
      price_monthly: priceMonthly,
      price_yearly: priceYearly,
      currency: /^[A-Z]{3}$/.test(String(input.currency ?? "")) ? input.currency : "USD",
      features,
      resume_limit: resumeLimit,
      pdf_monthly_limit: pdfLimit,
      price_pkr_monthly: pkrMonthly,
      price_pkr_yearly: pkrYearly,
      is_public: input.is_public !== false,
      is_active: input.is_active !== false,
      highlighted: Boolean(input.highlighted),
      badge: String(input.badge ?? "").trim().slice(0, 30),
      sort_order: Number.isInteger(Number(input.sort_order)) ? Number(input.sort_order) : 10,
    },
  });
  if (error) return { ok: false, message: friendly(error) };
  refreshAll();
  return { ok: true, message: "Plan saved. The pricing page updates within a few seconds.", data: { id } };
}

/* ------------------------------------------------------------------ */
/* Templates, categories, cover letter templates (admin)              */
/* ------------------------------------------------------------------ */
export async function saveTemplateAction(input: {
  slug: string;
  name?: string;
  category?: string;
  description?: string;
  layout_component?: string;
  color_options?: string[];
  default_font?: string;
  is_premium?: boolean;
  is_active?: boolean;
  sort_order?: number;
  isNew?: boolean;
}): Promise<AdminActionResult> {
  const admin = await assertAdmin("admin");
  if (!admin) return DENIED;
  const slug = String(input.slug ?? "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(slug)) return { ok: false, message: dbErrors.invalid_slug };
  const payload: Record<string, unknown> = { slug };
  if (input.name !== undefined) {
    const name = String(input.name).trim().slice(0, 60);
    if (!name) return { ok: false, message: "Give the template a name." };
    payload.name = name;
  }
  if (input.category !== undefined) payload.category = String(input.category).slice(0, 40);
  if (input.description !== undefined) payload.description = String(input.description).trim().slice(0, 300);
  if (input.color_options !== undefined) {
    const colors = input.color_options.filter((c) => /^#[0-9a-fA-F]{6}$/.test(c)).slice(0, 8);
    if (!colors.length) return { ok: false, message: "Add at least one colour (like #7c3aed)." };
    payload.color_options = colors;
  }
  if (input.default_font !== undefined) payload.default_font = String(input.default_font).slice(0, 20);
  if (input.is_premium !== undefined) payload.is_premium = Boolean(input.is_premium);
  if (input.is_active !== undefined) payload.is_active = Boolean(input.is_active);
  if (input.sort_order !== undefined && Number.isInteger(Number(input.sort_order))) payload.sort_order = Number(input.sort_order);
  if (input.isNew) {
    if (!payload.name || !payload.category || !input.layout_component) return { ok: false, message: "Name, category and layout are required." };
    payload.layout_component = String(input.layout_component).slice(0, 40);
  }
  const supabase = await db();
  if (input.isNew) {
    const { data: exists } = await supabase.from("templates").select("slug").eq("slug", slug).maybeSingle();
    if (exists) return { ok: false, message: "That ID is already used." };
  }
  const { error } = await supabase.rpc("admin_upsert_template", { p_template: payload });
  if (error) return { ok: false, message: friendly(error) };
  refreshAll();
  revalidatePath("/admin/templates");
  return { ok: true, message: input.isNew ? "Template created." : "Template saved." };
}

export async function saveCategoryAction(input: { name: string; newName?: string; sortOrder?: number; active?: boolean }): Promise<AdminActionResult> {
  const admin = await assertAdmin("admin");
  if (!admin) return DENIED;
  const name = String(input.name ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  const newName = input.newName ? String(input.newName).replace(/\s+/g, " ").trim().slice(0, 40) : null;
  if (name.length < 2 || (newName !== null && newName.length < 2)) return { ok: false, message: "Category names need at least 2 characters." };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_upsert_category", {
    p_name: name,
    p_new_name: newName,
    p_sort: Number.isInteger(input.sortOrder) ? input.sortOrder! : null,
    p_active: typeof input.active === "boolean" ? input.active : null,
  });
  if (error) return { ok: false, message: friendly(error) };
  refreshAll();
  revalidatePath("/admin/templates");
  return { ok: true, message: "Category saved." };
}

export async function deleteCategoryAction(name: string): Promise<AdminActionResult> {
  const admin = await assertAdmin("admin");
  if (!admin) return DENIED;
  const supabase = await db();
  const { error } = await supabase.rpc("admin_delete_category", { p_name: String(name).slice(0, 40) });
  if (error) return { ok: false, message: friendly(error) };
  refreshAll();
  revalidatePath("/admin/templates");
  return { ok: true, message: "Category deleted." };
}

export async function saveCoverTemplateAction(input: { id?: string; name: string; description?: string; body: string; is_active?: boolean; sort_order?: number }): Promise<AdminActionResult> {
  const admin = await assertAdmin("admin");
  if (!admin) return DENIED;
  const name = String(input.name ?? "").trim().slice(0, 60);
  const body = String(input.body ?? "").trim().slice(0, 6000);
  if (name.length < 2) return { ok: false, message: "Give the template a name." };
  if (body.length < 20) return { ok: false, message: "The letter text is too short." };
  if (input.id && !UUID.test(input.id)) return { ok: false, message: "Invalid template." };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_upsert_cover_letter_template", {
    p_template: { id: input.id ?? "", name, description: String(input.description ?? "").trim().slice(0, 200), body, is_active: input.is_active !== false, sort_order: Number.isInteger(input.sort_order) ? input.sort_order : 100 },
  });
  if (error) return { ok: false, message: friendly(error) };
  revalidatePath("/admin/templates");
  revalidatePath("/dashboard/cover-letters");
  return { ok: true, message: "Cover letter template saved." };
}

/* ------------------------------------------------------------------ */
/* Platform settings (super admin)                                    */
/* ------------------------------------------------------------------ */
export async function saveSettingsAction(input: Partial<PlatformSettings>): Promise<AdminActionResult> {
  const admin = await assertAdmin("super_admin");
  if (!admin) return DENIED;
  const text = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
  const payload: Record<string, unknown> = {};
  if (input.app_name !== undefined) {
    const v = text(input.app_name, 60);
    if (!v) return { ok: false, message: "The app name can't be empty." };
    payload.app_name = v;
  }
  if (input.short_name !== undefined) payload.short_name = text(input.short_name, 30) || text(input.app_name, 30);
  if (input.tagline !== undefined) payload.tagline = text(input.tagline, 120);
  if (input.support_email !== undefined) {
    const v = text(input.support_email, 200);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { ok: false, message: "Enter a valid support email." };
    payload.support_email = v;
  }
  if (input.logo_url !== undefined) {
    const v = text(input.logo_url, 500);
    if (v && !/^(https:\/\/|\/)[^\s"'<>]+$/.test(v)) return { ok: false, message: "The logo must be an https:// link or a /path in your public folder." };
    payload.logo_url = v;
  }
  if (input.maintenance_mode !== undefined) payload.maintenance_mode = Boolean(input.maintenance_mode);
  if (input.maintenance_message !== undefined) payload.maintenance_message = text(input.maintenance_message, 300) || "We are making some improvements. Please check back soon.";
  if (input.announcement_active !== undefined) payload.announcement_active = Boolean(input.announcement_active);
  if (input.announcement_text !== undefined) payload.announcement_text = text(input.announcement_text, 200);
  if (input.announcement_tone !== undefined) payload.announcement_tone = ["info", "success", "warning"].includes(String(input.announcement_tone)) ? input.announcement_tone : "info";
  if (input.announcement_link !== undefined) {
    const v = text(input.announcement_link, 300);
    if (v && !/^(https:\/\/|\/)[^\s"'<>]*$/.test(v)) return { ok: false, message: "The announcement link must start with https:// or /." };
    payload.announcement_link = v;
  }
  if (input.ai_enabled !== undefined) payload.ai_enabled = Boolean(input.ai_enabled);
  if (input.ai_model_override !== undefined) {
    const v = text(input.ai_model_override, 80);
    if (v && !/^[\w.:\-/]+$/.test(v)) return { ok: false, message: "The model name has invalid characters." };
    payload.ai_model_override = v;
  }
  for (const key of ["ai_input_cost_per_million", "ai_output_cost_per_million"] as const) {
    if (input[key] !== undefined) {
      const v = Number(input[key]);
      if (!Number.isFinite(v) || v < 0 || v > 100000) return { ok: false, message: "AI prices must be 0 or more." };
      payload[key] = Math.round(v * 10000) / 10000;
    }
  }
  if (input.ai_alert_daily_requests !== undefined) {
    const v = Number(input.ai_alert_daily_requests);
    if (!Number.isInteger(v) || v < 1 || v > 100000) return { ok: false, message: "The alert level must be a whole number above 0." };
    payload.ai_alert_daily_requests = v;
  }
  for (const [key, max] of [["business_name", 120], ["business_address", 300], ["business_tax_id", 60], ["invoice_footer", 300]] as const) {
    if (input[key] !== undefined) payload[key] = text(input[key], max);
  }
  if (input.business_name !== undefined && !payload.business_name) return { ok: false, message: "Enter the business name for invoices." };
  if (input.usd_pkr_rate !== undefined) {
    const v = Number(input.usd_pkr_rate);
    if (!Number.isFinite(v) || v <= 0 || v > 100000) return { ok: false, message: "The exchange rate must be above 0." };
    payload.usd_pkr_rate = Math.round(v * 100) / 100;
  }
  for (const [key, max] of [["renewal_reminder_days", 60], ["past_due_grace_days", 30]] as const) {
    if (input[key] !== undefined) {
      const v = Number(input[key]);
      if (!Number.isInteger(v) || v < 0 || v > max) return { ok: false, message: `Days must be a whole number from 0 to ${max}.` };
      payload[key] = v;
    }
  }
  if (input.manual_payments_enabled !== undefined) payload.manual_payments_enabled = Boolean(input.manual_payments_enabled);
  for (const [key, max] of [["manual_method", 40], ["manual_account_number", 40], ["manual_account_name", 80], ["manual_instructions", 400]] as const) {
    if (input[key] !== undefined) payload[key] = text(input[key], max);
  }
  if (input.manual_whatsapp !== undefined) {
    let v = text(input.manual_whatsapp, 30).replace(/\D/g, "");
    if (v.startsWith("0")) v = `92${v.slice(1)}`; // Pakistani local format 03XX… → 923XX…
    if (v && (v.length < 10 || v.length > 15)) return { ok: false, message: "Enter a valid WhatsApp number, e.g. 03001234567." };
    payload.manual_whatsapp = v;
  }
  if (input.manual_payments_enabled && !(payload.manual_account_number ?? "") && input.manual_account_number !== undefined) {
    return { ok: false, message: "Enter the account number customers should pay to." };
  }
  const supabase = await db();
  const { error } = await supabase.rpc("admin_update_settings", { p_settings: payload });
  if (error) return { ok: false, message: friendly(error) };
  refreshAll();
  return { ok: true, message: "Settings saved." };
}

/* ------------------------------------------------------------------ */
/* Refunds (super admin) — after refunding in the Stripe/Safepay dashboard */
/* ------------------------------------------------------------------ */
export async function markRefundedAction(paymentId: string, endPlan: boolean, note = ""): Promise<AdminActionResult> {
  const admin = await assertAdmin("super_admin");
  if (!admin) return DENIED;
  if (!UUID.test(paymentId)) return { ok: false, message: "Invalid payment." };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_mark_refunded" as never, { p_payment: paymentId, p_end_plan: Boolean(endPlan), p_note: note.trim().slice(0, 200) || null } as never);
  if (error) {
    if (/not_refundable/.test(error.message)) return { ok: false, message: "Only successful payments can be marked as refunded." };
    if (/payment_not_found/.test(error.message)) return { ok: false, message: "That payment no longer exists." };
    return { ok: false, message: friendly(error) };
  }
  revalidatePath("/admin/subscriptions");
  return { ok: true, message: endPlan ? "Marked as refunded and the plan was ended." : "Marked as refunded." };
}
