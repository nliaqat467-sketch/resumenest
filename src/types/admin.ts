export type AdminRole = "support" | "admin" | "super_admin";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}

export const roleRank: Record<AdminRole, number> = { support: 1, admin: 2, super_admin: 3 };
export const roleLabels: Record<AdminRole, string> = { support: "Support", admin: "Admin", super_admin: "Super Admin" };
export const hasRole = (role: AdminRole | null | undefined, min: AdminRole) => Boolean(role) && roleRank[role!] >= roleRank[min];

export interface AdminOverview {
  total_users: number;
  active_users_30d: number;
  new_users_30d: number;
  new_users_7d: number;
  suspended_users: number;
  paid_subscriptions: number;
  free_users: number;
  premium_subscribers: number;
  pro_subscribers: number;
  canceled_subscriptions: number;
  past_due_subscriptions: number;
  mrr: number;
  payments_total: number;
  payments_succeeded: number;
  payments_failed: number;
  revenue_total: number;
  revenue_30d: number;
  resumes_total: number;
  cover_letters_total: number;
  ai_requests_30d: number;
  pdf_downloads_30d: number;
  payment_provider_connected: boolean;
}

export interface SeriesPoint {
  day: string;
  value: number;
}

export interface AdminUserRow {
  id: string;
  email: string;
  full_name: string;
  country: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed: boolean;
  account_status: "active" | "suspended";
  plan: string;
  subscription_status: string;
  role: AdminRole | null;
  resume_count: number;
  ai_requests_30d: number;
  total_count: number;
}

export interface AdminUserDetail {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed: boolean;
  providers: string[];
  full_name: string;
  country: string | null;
  avatar_url: string | null;
  account_status: "active" | "suspended";
  suspended_at: string | null;
  suspended_reason: string | null;
  role: AdminRole | null;
  subscription: { plan: string; status: string; billing_interval: string; current_period_end: string | null; canceled_at: string | null; created_at: string; updated_at: string } | null;
  effective_plan: string;
  onboarding: { completed: boolean; career_level: string | null; target_job_title: string | null } | null;
  counts: { resumes: number; cover_letters: number; pdf_downloads_month: number; ai_requests_30d: number; ai_requests_24h: number };
  activity: { activity_type: string; description: string; created_at: string }[];
  payments: { amount: number; currency: string; status: string; plan: string | null; created_at: string }[];
}

export interface AdminAiReport {
  days: number;
  requests: number;
  failed: number;
  input_tokens: number;
  output_tokens: number;
  estimated_cost: number;
  cost_rates_set: boolean;
  by_feature: { feature: string; requests: number; failed: number; input_tokens: number; output_tokens: number }[];
  by_model: { model: string; requests: number }[];
  top_users: { user_id: string; email: string; plan: string; requests: number; tokens: number }[];
  unusual: { user_id: string; email: string; requests_24h: number; plan: string }[];
  alert_threshold: number;
}

export interface AdminPlanReport {
  total_users: number;
  paying_users: number;
  conversion_rate: number;
  plans: { id: string; name: string; tier: string; price_monthly: number; price_yearly: number; is_active: boolean; is_public: boolean; users: number; active_subscriptions: number; canceled: number; mrr: number; revenue: number }[];
}

export interface AdminPlanRow {
  id: string;
  name: string;
  tagline: string;
  tier: "free" | "premium" | "pro";
  price_monthly: number;
  price_yearly: number;
  currency: string;
  features: string[];
  resume_limit: number | null;
  pdf_monthly_limit: number | null;
  /** PKR price per month (Safepay); 0 = not sold in PKR. */
  price_pkr_monthly: number;
  price_pkr_yearly: number;
  is_public: boolean;
  is_active: boolean;
  highlighted: boolean;
  badge: string;
  sort_order: number;
}

export interface AdminSubscriptionRow {
  user_id: string;
  email: string;
  plan: string;
  status: string;
  billing_interval: string;
  current_period_end: string | null;
  canceled_at: string | null;
  created_at: string;
  updated_at: string;
  total_count: number;
}

export interface AdminPaymentRow {
  id: string;
  user_id: string | null;
  email: string | null;
  plan: string | null;
  amount: number;
  currency: string;
  status: string;
  provider: string;
  amount_usd: number | null;
  billing_interval: string | null;
  invoice_number: string | null;
  failure_reason: string | null;
  created_at: string;
  total_count: number;
}

export interface AdminTemplateRow {
  slug: string;
  name: string;
  category: string;
  description: string;
  layout_component: string;
  color_options: string[];
  preview_config: Record<string, unknown>;
  is_premium: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface AdminCategoryRow {
  name: string;
  sort_order: number;
  is_active: boolean;
  template_count: number;
}

export interface AuditEntry {
  id: number;
  admin_id: string | null;
  admin_email: string;
  admin_role: string;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AdminActionResult<T = null> {
  ok: boolean;
  message?: string;
  data?: T;
}
