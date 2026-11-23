// Browser stand-in for src/app/admin/actions.ts: checks the role like the server and records an audit entry.
import { hasRole, type AdminRole } from "@/types/admin";
import { wait } from "./nav";
const g = globalThis as unknown as { __ADMIN_ROLE?: AdminRole | null };
const DENIED = { ok: false, message: "You don't have permission to do this." };
const audit = (action: string, details: unknown) => {
  const rows = JSON.parse(localStorage.getItem("__adm_audit") ?? "[]");
  rows.unshift({ id: rows.length + 2, admin_id: "admin-1", admin_email: "owner@example.com", admin_role: g.__ADMIN_ROLE, action, target_type: "", target_id: "", details, created_at: new Date().toISOString() });
  localStorage.setItem("__adm_audit", JSON.stringify(rows));
};
const allowed = (min: AdminRole) => hasRole(g.__ADMIN_ROLE ?? null, min);
export type AdminLoginState = { ok: boolean; message?: string; values?: { email: string } };
export async function adminLoginAction(_p: AdminLoginState, form: FormData): Promise<AdminLoginState> {
  await wait(100);
  return { ok: false, message: form.get("email") === "user@example.com" ? "This account doesn't have admin access." : "Incorrect email or password.", values: { email: String(form.get("email")) } };
}
export async function adminLogoutAction() {}
export async function setAccountStatusAction(userId: string, status: string, reason = "") {
  await wait(100);
  if (!allowed("admin")) return DENIED;
  const map = JSON.parse(localStorage.getItem("__adm_status") ?? "{}");
  map[`u${Number(userId.slice(-12)) - 1}`] = status;
  localStorage.setItem("__adm_status", JSON.stringify(map));
  audit(status === "suspended" ? "user.suspend" : "user.reactivate", { reason });
  return { ok: true, message: status === "suspended" ? "Account suspended." : "Account reactivated." };
}
export async function setRoleAction() { await wait(100); if (!allowed("super_admin")) return DENIED; audit("user.role", {}); return { ok: true, message: "Role updated." }; }
export async function updateSubscriptionAction(input: unknown) { await wait(100); if (!allowed("admin")) return DENIED; audit("subscription.update", input); return { ok: true, message: "Subscription updated. (No payment was taken or refunded.)" }; }
export async function deleteUserAction() { await wait(100); if (!allowed("super_admin")) return DENIED; audit("user.delete", {}); return { ok: true, message: "Account permanently deleted." }; }
export async function savePlanAction(plan: Record<string, unknown>) {
  await wait(100);
  if (!allowed("super_admin")) return DENIED;
  if (plan.id === "free" && Number(plan.price_monthly) > 0) return { ok: false, message: "The Free plan must stay at $0." };
  const plans = JSON.parse(localStorage.getItem("__adm_plans") ?? "null") ?? (await import("./admin-data")).getPlans().then((p) => p);
  const list = await plans;
  const features = (plan.features as string[]).map((f) => f.trim()).filter(Boolean);
  const next = list.some((p: { id: string }) => p.id === plan.id) ? list.map((p: { id: string }) => (p.id === plan.id ? { ...plan, features } : p)) : [...list, { ...plan, features }];
  localStorage.setItem("__adm_plans", JSON.stringify(next));
  audit("plan.update", { after: plan });
  return { ok: true, message: "Plan saved." };
}
export async function saveTemplateAction(t: Record<string, unknown>) {
  await wait(100);
  if (!allowed("admin")) return DENIED;
  const o = JSON.parse(localStorage.getItem("__adm_tpl") ?? "{}");
  o[String(t.slug)] = { ...(o[String(t.slug)] ?? {}), name: t.name, category: t.category, is_premium: t.is_premium, is_active: t.is_active };
  localStorage.setItem("__adm_tpl", JSON.stringify(o));
  audit("template.update", t);
  return { ok: true, message: "Template saved." };
}
export async function saveCategoryAction(c: { name: string }) {
  await wait(100);
  if (!allowed("admin")) return DENIED;
  const cats = JSON.parse(localStorage.getItem("__adm_cats") ?? "null") ?? ["Professional", "Modern", "Minimal", "Executive", "Creative", "Corporate", "Student & Graduate", "Experienced Professional", "Technology & IT", "Academic"];
  if (!cats.includes(c.name)) cats.push(c.name);
  localStorage.setItem("__adm_cats", JSON.stringify(cats));
  audit("category.create", c);
  return { ok: true, message: "Category saved." };
}
export async function deleteCategoryAction(name: string) {
  await wait(100);
  if (!allowed("admin")) return DENIED;
  const cats = JSON.parse(localStorage.getItem("__adm_cats") ?? "[]").filter((c: string) => c !== name);
  localStorage.setItem("__adm_cats", JSON.stringify(cats));
  return { ok: true, message: "Category deleted." };
}
export async function saveCoverTemplateAction() { await wait(100); if (!allowed("admin")) return DENIED; return { ok: true, message: "Cover letter template saved." }; }
export async function saveSettingsAction(s: Record<string, unknown>) {
  await wait(100);
  if (!allowed("super_admin")) return DENIED;
  const cur = JSON.parse(localStorage.getItem("__adm_settings") ?? "null") ?? (await (await import("./admin-data")).getSettings());
  localStorage.setItem("__adm_settings", JSON.stringify({ ...cur, ...s }));
  audit("settings.update", { changed: Object.fromEntries(Object.entries(s).map(([k, v]) => [k, { from: cur[k], to: v }])) });
  return { ok: true, message: "Settings saved." };
}
export async function markRefundedAction() { await wait(100); if (!allowed("super_admin")) return DENIED; audit("payment.refund", {}); return { ok: true, message: "Marked as refunded." }; }
