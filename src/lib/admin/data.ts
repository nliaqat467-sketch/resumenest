import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AdminAiReport,
  AdminCategoryRow,
  AdminOverview,
  AdminPaymentRow,
  AdminPlanReport,
  AdminPlanRow,
  AdminSubscriptionRow,
  AdminTemplateRow,
  AdminUserDetail,
  AdminUserRow,
  AuditEntry,
  SeriesPoint,
} from "@/types/admin";
import type { CoverLetterTemplate, PlatformSettings } from "@/types/platform";

/**
 * Admin data. Every query runs as the signed-in admin: the database functions
 * (admin_*) and RLS policies check the role again, so a non-admin gets nothing.
 */

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await (supabase.rpc as unknown as (n: string, a?: Record<string, unknown>) => Promise<{ data: T; error: { message: string } | null }>)(name, args);
  if (error) throw new Error(`Admin data could not be loaded (${name}).`);
  return data;
}

const num = (value: unknown) => Number(value ?? 0);

export async function getOverview(): Promise<AdminOverview> {
  const raw = await rpc<Record<string, unknown>>("admin_overview");
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, typeof v === "boolean" ? v : num(v)])) as unknown as AdminOverview;
}

export type Metric = "signups" | "active" | "revenue" | "ai" | "downloads" | "resumes";
export async function getSeries(metric: Metric, days = 30): Promise<SeriesPoint[]> {
  const rows = await rpc<{ day: string; value: number | string }[]>("admin_timeseries", { p_metric: metric, p_days: days });
  return (rows ?? []).map((r) => ({ day: r.day, value: num(r.value) }));
}

export interface UserFilters {
  search?: string;
  plan?: string;
  status?: string;
  role?: string;
  page?: number;
}
export const USERS_PER_PAGE = 25;
export async function listUsers(filters: UserFilters): Promise<{ rows: AdminUserRow[]; total: number }> {
  const page = Math.max(1, filters.page ?? 1);
  const rows = await rpc<AdminUserRow[]>("admin_list_users", {
    p_search: (filters.search ?? "").slice(0, 100),
    p_plan: filters.plan ?? "",
    p_status: filters.status ?? "",
    p_role: filters.role ?? "",
    p_limit: USERS_PER_PAGE,
    p_offset: (page - 1) * USERS_PER_PAGE,
  });
  const list = (rows ?? []).map((r) => ({ ...r, resume_count: num(r.resume_count), ai_requests_30d: num(r.ai_requests_30d), total_count: num(r.total_count) }));
  return { rows: list, total: list[0]?.total_count ?? 0 };
}

export async function getUserDetail(id: string): Promise<AdminUserDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return (await rpc<AdminUserDetail | null>("admin_user_detail", { p_user: id })) ?? null;
}

export async function getAiReport(days = 30): Promise<AdminAiReport> {
  const r = await rpc<AdminAiReport>("admin_ai_report", { p_days: days });
  return { ...r, requests: num(r.requests), failed: num(r.failed), input_tokens: num(r.input_tokens), output_tokens: num(r.output_tokens), estimated_cost: num(r.estimated_cost) };
}

export async function getPlanReport(): Promise<AdminPlanReport> {
  const r = await rpc<AdminPlanReport>("admin_plan_report");
  return {
    ...r,
    conversion_rate: num(r.conversion_rate),
    plans: (r.plans ?? []).map((p) => ({ ...p, price_monthly: num(p.price_monthly), price_yearly: num(p.price_yearly), users: num(p.users), active_subscriptions: num(p.active_subscriptions), canceled: num(p.canceled), mrr: num(p.mrr), revenue: num(p.revenue) })),
  };
}

export async function getPlans(): Promise<AdminPlanRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("plans").select("*").order("sort_order");
  return ((data ?? []) as AdminPlanRow[]).map((p) => ({ ...p, price_monthly: num(p.price_monthly), price_yearly: num(p.price_yearly), price_pkr_monthly: num(p.price_pkr_monthly), price_pkr_yearly: num(p.price_pkr_yearly) }));
}

export async function listSubscriptions(status = "", plan = "", page = 1): Promise<{ rows: AdminSubscriptionRow[]; total: number }> {
  const rows = await rpc<AdminSubscriptionRow[]>("admin_list_subscriptions", { p_status: status, p_plan: plan, p_limit: 50, p_offset: (Math.max(1, page) - 1) * 50 });
  return { rows: rows ?? [], total: num(rows?.[0]?.total_count) };
}

export async function listPayments(status = "", page = 1): Promise<{ rows: AdminPaymentRow[]; total: number }> {
  const rows = await rpc<AdminPaymentRow[]>("admin_list_payments", { p_status: status, p_limit: 50, p_offset: (Math.max(1, page) - 1) * 50 });
  return { rows: (rows ?? []).map((r) => ({ ...r, amount: num(r.amount), amount_usd: r.amount_usd === null ? null : num(r.amount_usd) })), total: num(rows?.[0]?.total_count) };
}

export async function getTemplatesAdmin(): Promise<{ templates: AdminTemplateRow[]; categories: AdminCategoryRow[]; coverTemplates: CoverLetterTemplate[] }> {
  const supabase = await createSupabaseServerClient();
  const [t, c, cl] = await Promise.all([
    supabase.from("templates").select("slug, name, category, description, layout_component, color_options, preview_config, is_premium, is_active, sort_order").order("sort_order"),
    supabase.from("template_categories").select("name, sort_order, is_active").order("sort_order"),
    supabase.from("cover_letter_templates").select("*").order("sort_order"),
  ]);
  const templates = (t.data ?? []) as AdminTemplateRow[];
  const categories = ((c.data ?? []) as Omit<AdminCategoryRow, "template_count">[]).map((cat) => ({ ...cat, template_count: templates.filter((x) => x.category === cat.name).length }));
  return { templates, categories, coverTemplates: (cl.data ?? []) as CoverLetterTemplate[] };
}

export async function getSettings(): Promise<PlatformSettings | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("platform_settings").select("*").eq("id", 1).maybeSingle();
  if (!data) return null;
  const s = data as PlatformSettings;
  return { ...s, ai_input_cost_per_million: num(s.ai_input_cost_per_million), ai_output_cost_per_million: num(s.ai_output_cost_per_million) };
}

export const LOGS_PER_PAGE = 50;
export async function listAudit(filters: { action?: string; admin?: string; page?: number }): Promise<{ rows: AuditEntry[]; total: number }> {
  const supabase = await createSupabaseServerClient();
  const page = Math.max(1, filters.page ?? 1);
  let query = supabase.from("admin_audit_log").select("*", { count: "exact" }).order("created_at", { ascending: false });
  if (filters.action) query = query.like("action", `${filters.action.replace(/[%_]/g, "")}%`);
  if (filters.admin) query = query.ilike("admin_email", `%${filters.admin.replace(/[%_]/g, "")}%`);
  const { data, count } = await query.range((page - 1) * LOGS_PER_PAGE, page * LOGS_PER_PAGE - 1);
  return { rows: (data ?? []) as AuditEntry[], total: count ?? 0 };
}
