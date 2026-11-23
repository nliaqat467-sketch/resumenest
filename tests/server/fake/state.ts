// Shared in-memory "request" + "Supabase" state for server tests.
export interface CookieRec { value: string; options?: Record<string, unknown> }
export const req = { cookies: new Map<string, CookieRec>(), headers: new Map<string, string>() };
export function resetRequest(ip = "1.2.3.4") {
  req.cookies.clear();
  req.headers.clear();
  req.headers.set("host", "localhost:3000");
  req.headers.set("x-forwarded-for", ip);
}
export interface FakeUser {
  id: string; email: string; password: string; confirmed: boolean; meta: Record<string, unknown>;
  providers: string[]; created_at: string; last_sign_in_at: string | null; new_email: string | null;
}
export const db = {
  confirmEmail: true,
  users: [] as FakeUser[],
  tables: {} as Record<string, Record<string, unknown>[]>,
  storage: [] as { bucket: string; path: string }[],
  emails: [] as { type: string; to: string; token: string; redirectTo?: string }[],
  tokens: new Map<string, { userId: string; type: string }>(),
};
export function resetDb() {
  db.confirmEmail = true;
  db.users = [];
  db.tables = { profiles: [], user_preferences: [], user_activity: [], user_onboarding: [], subscriptions: [], saved_templates: [], user_template_selections: [], resumes: [], ai_usage: [], cover_letters: [], pdf_downloads: [], user_roles: [], admin_audit_log: [], plans: [], templates: [], template_categories: [], cover_letter_templates: [], platform_settings: [{ id: 1, maintenance_mode: false, ai_enabled: true, app_name: "ResumeNest" }], checkout_sessions: [], payments: [], invoices: [], payment_events: [] };
  db.storage = [];
  db.emails = [];
  db.tokens = new Map();
}
resetDb();
resetRequest();
