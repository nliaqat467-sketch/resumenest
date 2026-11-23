// Sample data for testing the admin UI in the browser only (the real pages read the database).
import type { AdminPlanRow } from "@/types/admin";
const day = (i: number) => new Date(Date.UTC(2026, 10, 22) - i * 864e5).toISOString().slice(0, 10);
const series = (days: number, f: (i: number) => number) => Array.from({ length: days }, (_, k) => ({ day: day(days - 1 - k), value: f(k) }));
const store = (k: string, d: unknown) => { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; };
export const USERS_PER_PAGE = 25;
export const LOGS_PER_PAGE = 50;
const basePlans: AdminPlanRow[] = [
  { id: "free", name: "Free", tagline: "Make your first CV.", tier: "free", price_monthly: 0, price_yearly: 0, currency: "USD", features: ["14 free templates", "1 CV"], resume_limit: 1, pdf_monthly_limit: 3, ai_daily_limit: 0, is_public: true, is_active: true, highlighted: false, badge: "", sort_order: 1 },
  { id: "premium", name: "Premium", tagline: "Get hired.", tier: "premium", price_monthly: 7, price_yearly: 5, currency: "USD", features: ["All templates", "AI writing"], resume_limit: null, pdf_monthly_limit: null, ai_daily_limit: 60, is_public: true, is_active: true, highlighted: true, badge: "Most Popular", sort_order: 2 },
  { id: "pro", name: "Pro", tagline: "Serious moves.", tier: "pro", price_monthly: 15, price_yearly: 12, currency: "USD", features: ["Everything in Premium", "AI Resume Generator"], resume_limit: null, pdf_monthly_limit: null, ai_daily_limit: 200, is_public: true, is_active: true, highlighted: false, badge: "", sort_order: 3 },
];
export const getPlans = async () => store("__adm_plans", basePlans) as AdminPlanRow[];
const users = Array.from({ length: 30 }, (_, i) => ({
  id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
  email: i === 0 ? "ayesha@example.com" : `user${i + 1}@example.com`,
  full_name: i === 0 ? "Ayesha Khan" : `User ${i + 1}`,
  country: "Pakistan",
  created_at: `${day(i)}T10:00:00Z`,
  last_sign_in_at: `${day(i % 5)}T12:00:00Z`,
  email_confirmed: i % 7 !== 3,
  account_status: (store("__adm_status", {}) as Record<string, string>)[`u${i}`] ?? (i === 4 ? "suspended" : "active"),
  plan: i % 10 === 0 ? "pro" : i % 3 === 0 ? "premium" : "free",
  subscription_status: i === 6 ? "canceled" : "active",
  role: i === 1 ? "admin" : null,
  resume_count: i % 4,
  ai_requests_30d: i % 3 === 0 ? 12 : 0,
  total_count: 30,
}));
export async function listUsers(f: { search?: string; plan?: string; status?: string; role?: string; page?: number }) {
  const q = (f.search ?? "").toLowerCase();
  const rows = users.filter((u) => (!q || `${u.email} ${u.full_name}`.toLowerCase().includes(q)) && (!f.plan || u.plan === f.plan) && (!f.status || u.account_status === f.status) && (!f.role || (f.role === "user" ? !u.role : u.role === f.role)));
  const page = Math.max(1, f.page ?? 1);
  return { rows: rows.slice((page - 1) * 25, page * 25).map((r) => ({ ...r, total_count: rows.length })), total: rows.length } as never;
}
export async function getUserDetail(id: string) {
  const u = users.find((x) => x.id === id);
  if (!u) return null;
  return {
    id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at, email_confirmed: u.email_confirmed, providers: ["email"],
    full_name: u.full_name, country: u.country, avatar_url: null, account_status: u.account_status, suspended_at: null, suspended_reason: u.account_status === "suspended" ? "Spam" : null,
    role: u.role, subscription: { plan: u.plan, status: u.subscription_status, billing_interval: "monthly", current_period_end: null, canceled_at: null, created_at: u.created_at, updated_at: u.created_at },
    effective_plan: u.subscription_status === "active" ? u.plan : "free", onboarding: { completed: true, career_level: "experienced", target_job_title: "Frontend Developer" },
    counts: { resumes: u.resume_count, cover_letters: 1, pdf_downloads_month: 2, ai_requests_30d: u.ai_requests_30d, ai_requests_24h: 1 },
    activity: [{ activity_type: "signed_in", description: "Signed in with email and password.", created_at: u.last_sign_in_at }],
    payments: [],
  } as never;
}
export async function getOverview() {
  return { total_users: 30, active_users_30d: 22, new_users_30d: 30, new_users_7d: 7, suspended_users: 1, paid_subscriptions: 12, free_users: 18, premium_subscribers: 9, pro_subscribers: 3, canceled_subscriptions: 1, past_due_subscriptions: 0, mrr: 108, payments_total: 0, payments_succeeded: 0, payments_failed: 0, revenue_total: 0, revenue_30d: 0, resumes_total: 41, cover_letters_total: 6, ai_requests_30d: 120, pdf_downloads_30d: 55, payment_provider_connected: false };
}
export async function getSeries(metric: string, days = 30) {
  return series(days, (k) => (metric === "revenue" ? 0 : ((k * 7) % 5) + (metric === "active" ? 6 : 1)));
}
export async function getAiReport(days = 30) {
  return { days, requests: 120, failed: 3, input_tokens: 240000, output_tokens: 90000, estimated_cost: 0, cost_rates_set: false,
    by_feature: [{ feature: "summary", requests: 60, failed: 1, input_tokens: 1, output_tokens: 1 }, { feature: "improve", requests: 40, failed: 2, input_tokens: 1, output_tokens: 1 }, { feature: "cover_letter", requests: 20, failed: 0, input_tokens: 1, output_tokens: 1 }],
    by_model: [{ model: "claude-haiku-5-5", requests: 120 }],
    top_users: [{ user_id: users[0].id, email: users[0].email, plan: "pro", requests: 45, tokens: 90000 }],
    unusual: [{ user_id: users[0].id, email: users[0].email, requests_24h: 52, plan: "pro" }], alert_threshold: 40 };
}
export async function getPlanReport() {
  const plans = await getPlans();
  return { total_users: 30, paying_users: 12, conversion_rate: 40, plans: plans.map((p) => ({ ...p, users: p.tier === "free" ? 18 : p.tier === "premium" ? 9 : 3, active_subscriptions: p.tier === "free" ? 18 : 9, canceled: 1, mrr: p.tier === "premium" ? 63 : p.tier === "pro" ? 45 : 0, revenue: 0 })) };
}
export async function listSubscriptions(status = "", plan = "") {
  const rows = users.filter((u) => (!status || u.subscription_status === status) && (!plan || u.plan === plan)).map((u) => ({ user_id: u.id, email: u.email, plan: u.plan, status: u.subscription_status, billing_interval: "monthly", current_period_end: null, canceled_at: null, created_at: u.created_at, updated_at: u.created_at, total_count: 30 }));
  return { rows, total: rows.length };
}
export async function listPayments() {
  const rows = [{ id: "pay-1", user_id: users[0].id, email: users[0].email, plan: "pro", amount: 3999, currency: "PKR", amount_usd: 14.28, status: "succeeded", provider: "safepay", billing_interval: "monthly", invoice_number: "INV-2026-000001", failure_reason: null, created_at: "2026-11-20T10:00:00Z", total_count: 1 }];
  return { rows, total: 1 };
}
export async function getTemplatesAdmin() {
  const { templateCatalog } = await import("@/config/templates/catalog");
  const cats = store("__adm_cats", ["Professional", "Modern", "Minimal", "Executive", "Creative", "Corporate", "Student & Graduate", "Experienced Professional", "Technology & IT", "Academic"]) as string[];
  const overrides = store("__adm_tpl", {}) as Record<string, Record<string, unknown>>;
  const templates = templateCatalog.map((t, i) => ({ slug: t.slug, name: t.name, category: t.category, description: t.description, layout_component: t.variant, color_options: t.accents, preview_config: { default_font: t.pairing }, is_premium: t.access === "premium", is_active: true, sort_order: i, ...(overrides[t.slug] ?? {}) }));
  return {
    templates,
    categories: cats.map((name, i) => ({ name, sort_order: i + 1, is_active: true, template_count: templates.filter((t) => t.category === name).length })),
    coverTemplates: [{ id: "11111111-1111-4111-8111-111111111111", name: "Classic", description: "Formal and safe.", body: "Dear Hiring Manager, I am applying for {{job_title}} at {{company}}. {{name}}", is_active: true, sort_order: 1 }],
  };
}
export async function getSettings() {
  return store("__adm_settings", { app_name: "ResumeNest", short_name: "ResumeNest", tagline: "AI-powered resumes that open doors", support_email: "support@example.com", logo_url: null, maintenance_mode: false, maintenance_message: "Back soon.", announcement_active: false, announcement_text: "", announcement_tone: "info", announcement_link: "", ai_enabled: true, ai_model_override: "", ai_input_cost_per_million: 0, ai_output_cost_per_million: 0, ai_alert_daily_requests: 40, updated_at: "2026-11-22T10:00:00Z" });
}
export async function listAudit() {
  const rows = store("__adm_audit", [{ id: 1, admin_id: "admin-1", admin_email: "owner@example.com", admin_role: "super_admin", action: "plan.update", target_type: "plan", target_id: "premium", details: { before: { price_monthly: 5 }, after: { price_monthly: 7 } }, created_at: "2026-11-22T09:00:00Z" }]);
  return { rows, total: rows.length };
}
