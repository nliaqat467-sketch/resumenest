// In-memory stand-in for Supabase Auth/DB/Storage, modelled on documented Supabase behaviour.
import { db, type FakeUser } from "./state";
import { isPremiumTemplate, getTemplateBySlug } from "@/config/templates";

export const SESSION_COOKIE = "sb-test-auth-token";
export const SERVICE_KEY = "service-role-test-key";
let counter = 0;
const newId = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`;
const newToken = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
const now = () => new Date().toISOString();
const err = (code: string, message: string, status = 400) => ({ code, message, status, name: "AuthApiError" });

function toUser(u: FakeUser) {
  return {
    id: u.id, email: u.email, email_confirmed_at: u.confirmed ? "2026-11-01T00:00:00Z" : null,
    created_at: u.created_at, last_sign_in_at: u.last_sign_in_at, new_email: u.new_email,
    app_metadata: { provider: u.providers[0], providers: u.providers }, user_metadata: u.meta,
    identities: [{ id: u.id, provider: u.providers[0] }],
  };
}

/** Mirrors the SQL trigger public.handle_new_user(). */
function signupTrigger(u: FakeUser) {
  const t = db.tables;
  t.profiles.push({ id: u.id, email: u.email, full_name: String(u.meta.full_name ?? ""), avatar_url: null, country: (u.meta.country as string) || null });
  t.user_preferences.push({ id: newId(), user_id: u.id, preferred_language: "en", preferred_theme: "system", preferred_currency: "USD" });
  t.user_onboarding.push({ id: newId(), user_id: u.id, completed: false, career_level: null, target_job_title: null, preferred_cv_style: null });
  t.subscriptions.push({ id: newId(), user_id: u.id, plan: "free", status: "active" });
  t.user_activity.push({ id: newId(), user_id: u.id, activity_type: "account_created", description: "Your ResumeNest account was created.", created_at: now() });
}

type Adapter = { getAll(): { name: string; value: string }[]; setAll(list: { name: string; value: string; options: Record<string, unknown> }[]): void } | null;
type Mode = "user" | "stateless" | "admin";

function makeClient(adapter: Adapter, mode: Mode) {
  let statelessId: string | null = null;
  const currentId = (): string | null => {
    if (mode === "admin") return null;
    if (mode === "stateless") return statelessId;
    const c = adapter!.getAll().find((item) => item.name === SESSION_COOKIE);
    return c && db.users.some((u) => u.id === c.value) ? c.value : null;
  };
  const setSession = (id: string | null) => {
    if (mode === "stateless") { statelessId = id; return; }
    adapter?.setAll([{ name: SESSION_COOKIE, value: id ?? "", options: id ? { path: "/", sameSite: "lax", maxAge: 34_560_000 } : { path: "/", maxAge: 0 } }]);
  };
  const find = (id: string | null) => db.users.find((u) => u.id === id);

  const auth = {
    async signUp({ email, password, options }: { email: string; password: string; options?: { data?: Record<string, unknown>; emailRedirectTo?: string } }) {
      const existing = db.users.find((u) => u.email === email);
      if (existing) {
        if (db.confirmEmail) return { data: { user: { ...toUser(existing), identities: [] }, session: null }, error: null };
        return { data: { user: null, session: null }, error: err("user_already_exists", "User already registered", 422) };
      }
      const u: FakeUser = { id: newId(), email, password, confirmed: !db.confirmEmail, meta: { ...(options?.data ?? {}) }, providers: ["email"], created_at: now(), last_sign_in_at: null, new_email: null };
      db.users.push(u);
      signupTrigger(u);
      if (db.confirmEmail) {
        const token = newToken();
        db.tokens.set(token, { userId: u.id, type: "email" });
        db.emails.push({ type: "signup", to: email, token, redirectTo: options?.emailRedirectTo });
        return { data: { user: toUser(u), session: null }, error: null };
      }
      setSession(u.id);
      return { data: { user: toUser(u), session: { access_token: "t" } }, error: null };
    },
    async signInWithPassword({ email, password }: { email: string; password: string }) {
      const u = db.users.find((x) => x.email === email);
      if (!u || u.password !== password) return { data: { user: null, session: null }, error: err("invalid_credentials", "Invalid login credentials") };
      if (!u.confirmed) return { data: { user: null, session: null }, error: err("email_not_confirmed", "Email not confirmed") };
      u.last_sign_in_at = now();
      setSession(u.id);
      return { data: { user: toUser(u), session: { access_token: "t" } }, error: null };
    },
    async getUser() {
      const u = find(currentId());
      return { data: { user: u ? toUser(u) : null }, error: u ? null : err("session_missing", "Auth session missing!", 401) };
    },
    async getSession() { const u = find(currentId()); return { data: { session: u ? { user: toUser(u) } : null } }; },
    async signOut() { setSession(null); return { error: null }; },
    async resetPasswordForEmail(email: string, options?: { redirectTo?: string }) {
      const u = db.users.find((x) => x.email === email);
      if (u) {
        const token = newToken();
        db.tokens.set(token, { userId: u.id, type: "recovery" });
        db.emails.push({ type: "recovery", to: email, token, redirectTo: options?.redirectTo });
      }
      return { data: {}, error: null };
    },
    async resend({ email, options }: { type: string; email: string; options?: { emailRedirectTo?: string } }) {
      const u = db.users.find((x) => x.email === email);
      if (u && !u.confirmed) {
        const token = newToken();
        db.tokens.set(token, { userId: u.id, type: "email" });
        db.emails.push({ type: "signup", to: email, token, redirectTo: options?.emailRedirectTo });
      }
      return { data: {}, error: null };
    },
    async verifyOtp({ type, token_hash }: { type: string; token_hash: string }) {
      const rec = db.tokens.get(token_hash);
      const okType = rec && (rec.type === type || (rec.type === "email" && type === "signup"));
      if (!rec || !okType) return { data: {}, error: err("otp_expired", "Email link is invalid or has expired", 403) };
      db.tokens.delete(token_hash);
      const u = find(rec.userId)!;
      if (rec.type === "email") u.confirmed = true;
      if (rec.type === "email_change" && u.new_email) {
        u.email = u.new_email;
        u.new_email = null;
        const profile = db.tables.profiles.find((p) => p.id === u.id);
        if (profile) profile.email = u.email;
      }
      setSession(u.id);
      return { data: { user: toUser(u) }, error: null };
    },
    async exchangeCodeForSession(code: string) {
      const rec = db.tokens.get(code);
      if (!rec) return { data: {}, error: err("bad_code", "invalid flow state", 400) };
      db.tokens.delete(code);
      setSession(rec.userId);
      return { data: {}, error: null };
    },
    async signInWithOAuth({ options }: { provider: string; options: { redirectTo: string } }) {
      return { data: { url: `https://accounts.google.com/o/oauth2/v2/auth?redirect=${encodeURIComponent(options.redirectTo)}` }, error: null };
    },
    async updateUser(attrs: { password?: string; email?: string; data?: Record<string, unknown> }) {
      const u = find(currentId());
      if (!u) return { data: { user: null }, error: err("session_missing", "Auth session missing!", 401) };
      if (attrs.password) {
        if (attrs.password === u.password) return { data: { user: null }, error: err("same_password", "New password should be different from the old password.", 422) };
        u.password = attrs.password;
      }
      if (attrs.email) {
        u.new_email = attrs.email;
        const token = newToken();
        db.tokens.set(token, { userId: u.id, type: "email_change" });
        db.emails.push({ type: "email_change", to: attrs.email, token });
      }
      if (attrs.data) Object.assign(u.meta, attrs.data);
      return { data: { user: toUser(u) }, error: null };
    },
    onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
    admin: {
      async updateUserById(id: string, attrs: Record<string, unknown>) {
        if (mode !== "admin") return { data: null, error: err("not_admin", "User not allowed", 403) };
        const u = db.users.find((x) => x.id === id);
        if (!u) return { data: null, error: err("user_not_found", "User not found", 404) };
        (u as unknown as { banned: boolean }).banned = attrs.ban_duration !== "none";
        return { data: { user: toUser(u) }, error: null };
      },
      async deleteUser(id: string) {
        if (mode !== "admin") return { data: null, error: err("not_admin", "User not allowed", 403) };
        db.users = db.users.filter((u) => u.id !== id);
        for (const name of Object.keys(db.tables)) db.tables[name] = db.tables[name].filter((r) => r.user_id !== id && r.id !== id);
        return { data: {}, error: null };
      },
    },
  };

  function from(table: string) {
    const q = { op: "select", values: null as unknown, conflict: "", filters: [] as [string, unknown][], single: false, order: null as null | { col: string; asc: boolean }, limit: 0 };
    const ownerKey = table === "profiles" ? "id" : "user_id";
    const PUBLIC = ["plans", "templates", "template_categories", "cover_letter_templates", "platform_settings"];
    const ADMIN_ONLY = ["user_roles", "admin_audit_log", "payment_events"];
    const READ_ONLY = ["payments", "invoices", "checkout_sessions", "subscriptions"];
    const visible = (row: Record<string, unknown>) =>
      mode === "admin" || (PUBLIC.includes(table) && q.op === "select") || (!ADMIN_ONLY.includes(table) && currentId() !== null && row[ownerKey] === currentId()); // RLS
    const exec = () => {
      const rows = db.tables[table];
      if (mode !== "admin" && q.op !== "select" && (PUBLIC.includes(table) || ADMIN_ONLY.includes(table) || READ_ONLY.includes(table))) return { data: null, error: { code: "42501", message: "permission denied for table " + table } };
      if (q.op === "upsert") {
        const item = q.values as Record<string, unknown>;
        if (mode !== "admin" && item[ownerKey] !== currentId()) return { data: null, error: { code: "42501", message: "new row violates row-level security policy" } };
        if (table === "user_template_selections") {
          // Mirrors trigger public.enforce_template_access()
          const t = getTemplateBySlug(String(item.template_slug));
          if (!t || t.isActive === false) return { data: null, error: { code: "P0001", message: "template_unavailable" } };
          const sub = db.tables.subscriptions.find((x) => x.user_id === item.user_id);
          const paid = sub && ["premium", "pro"].includes(String(sub.plan)) && ["active", "trialing"].includes(String(sub.status));
          if (isPremiumTemplate(t) && !paid) return { data: null, error: { code: "P0001", message: "premium_required" } };
        }
        const existing = rows.find((r) => r[q.conflict] === item[q.conflict]);
        if (existing) Object.assign(existing, item, { selected_at: now() });
        else rows.push({ selected_at: now(), ...item });
        return { data: null, error: null };
      }
      if (q.op === "insert") {
        const inserted: Record<string, unknown>[] = [];
        for (const item of ([] as Record<string, unknown>[]).concat(q.values as Record<string, unknown>)) {
          if (mode !== "admin" && item[ownerKey] !== currentId()) return { data: null, error: { code: "42501", message: "new row violates row-level security policy" } };
          if (table === "saved_templates" && rows.some((r) => r.user_id === item.user_id && r.template_slug === item.template_slug)) return { data: null, error: { code: "23505", message: "duplicate key value" } };
          if (table === "resumes") {
            // Mirrors trigger public.enforce_resume_limit() + FK to templates
            if (!getTemplateBySlug(String(item.template_slug))) return { data: null, error: { code: "23503", message: "violates foreign key constraint" } };
            const sub = db.tables.subscriptions.find((x) => x.user_id === item.user_id);
            const paid = sub && ["premium", "pro"].includes(String(sub.plan)) && ["active", "trialing"].includes(String(sub.status));
            if (!paid && rows.filter((r) => r.user_id === item.user_id).length >= 1) return { data: null, error: { code: "P0001", message: "resume_limit", hint: "1" } };
            if (typeof item.title !== "string" || !item.title.trim()) return { data: null, error: { code: "23514", message: "check constraint" } };
            const row = { id: newId(), created_at: now(), updated_at: now(), version: 1, ...item };
            rows.push(row);
            inserted.push(row);
            continue;
          }
          const row = { id: newId(), created_at: now(), ...item };
          rows.push(row);
          inserted.push(row);
        }
        return q.single ? { data: inserted[0] ?? null, error: null } : { data: null, error: null };
      }
      let target = rows.filter((r) => visible(r) && q.filters.every(([c, v]) => r[c] === v));
      if (q.op === "update") {
        if (mode !== "admin" && table === "resumes" && ("user_id" in (q.values as object) || "version" in (q.values as object))) return { data: null, error: { code: "42501", message: "permission denied for column" } };
        target.forEach((r) => {
          const before = JSON.stringify(r);
          Object.assign(r, q.values);
          // Mirrors trigger public.bump_resume_version()
          if (table === "resumes" && JSON.stringify(r) !== before) { r.version = Number(r.version) + 1; r.updated_at = now(); }
        });
        return q.single ? { data: target[0] ?? null, error: null } : { data: null, error: null };
      }
      if (q.op === "delete") { db.tables[table] = rows.filter((r) => !target.includes(r)); return { data: null, error: null }; }
      if (q.order) { const { col, asc } = q.order; target = [...target].sort((a, b) => (String(a[col]) < String(b[col]) ? -1 : 1) * (asc ? 1 : -1)); }
      if (q.limit) target = target.slice(0, q.limit);
      return q.single ? { data: target[0] ?? null, error: null } : { data: target, error: null };
    };
    const builder = {
      select() { return builder; },
      insert(values: unknown) { q.op = "insert"; q.values = values; return builder; },
      update(values: unknown) { q.op = "update"; q.values = values; return builder; },
      upsert(values: unknown, opts?: { onConflict?: string }) { q.op = "upsert"; q.values = values; q.conflict = opts?.onConflict ?? "id"; return builder; },
      delete() { q.op = "delete"; return builder; },
      eq(col: string, value: unknown) { q.filters.push([col, value]); return builder; },
      order(col: string, opts?: { ascending?: boolean }) { q.order = { col, asc: opts?.ascending ?? true }; return builder; },
      limit(n: number) { q.limit = n; return builder; },
      maybeSingle() { q.single = true; return Promise.resolve(exec()); },
      then(resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) { return Promise.resolve(exec()).then(resolve, reject); },
    };
    return builder;
  }

  const storage = {
    from(bucket: string) {
      const own = (path: string) => mode === "admin" || path.startsWith(`${currentId()}/`);
      return {
        async upload(path: string) {
          if (!own(path)) return { data: null, error: { message: "new row violates row-level security policy" } };
          db.storage.push({ bucket, path });
          return { data: { path }, error: null };
        },
        async list(prefix: string) {
          // Like Supabase: one level only (sub-folders appear once, by name).
          const names = db.storage.filter((f) => f.bucket === bucket && f.path.startsWith(`${prefix}/`)).map((f) => f.path.slice(prefix.length + 1).split("/")[0]);
          return { data: [...new Set(names)].map((name) => ({ name })), error: null };
        },
        async remove(paths: string[]) {
          db.storage = db.storage.filter((f) => !(f.bucket === bucket && paths.includes(f.path) && own(f.path)));
          return { data: [], error: null };
        },
        async copy(from: string, to: string) {
          if (!own(from) || !own(to) || !db.storage.some((f) => f.bucket === bucket && f.path === from)) return { data: null, error: { message: "Object not found" } };
          db.storage.push({ bucket, path: to });
          return { data: { path: to }, error: null };
        },
        getPublicUrl(path: string) { return { data: { publicUrl: `https://test.supabase.co/storage/v1/object/public/${bucket}/${path}` } }; },
      };
    },
  };

  // Mirrors SECURITY DEFINER function public.template_popularity(): anonymous counts only.
  async function rpc(name: string, args: Record<string, unknown> = {}) {
    // Mirrors the plan functions in migration 20261122000007 (security definer, auth.uid()).
    const planOf = (uid: string) => {
      const sub = db.tables.subscriptions.find((x) => x.user_id === uid);
      return sub && ["active", "trialing"].includes(String(sub.status)) ? String(sub.plan) : "free";
    };
    if (["start_ai_request", "complete_ai_usage", "release_ai_usage", "record_pdf_download", "pdf_downloads_left"].includes(name)) {
      const uid = currentId();
      if (!uid) return { data: null, error: { code: "42501", message: "not_authenticated" } };
      const plan = planOf(uid);
      if (name === "start_ai_request") {
        const needed = ({ summary: "premium", experience: "premium", skills: "premium", improve: "premium", cover_letter: "pro", ats_review: "pro", resume_draft: "pro" } as Record<string, string>)[String(args.p_feature)];
        if (!needed) return { data: null, error: { message: "unknown_feature" } };
        if (!(plan === "pro" || (needed === "premium" && plan === "premium"))) return { data: null, error: { code: "P0001", message: "ai_plan_required", hint: needed } };
        const id = newId();
        db.tables.ai_usage.push({ id, user_id: uid, feature: args.p_feature, status: "pending", created_at: now() });
        return { data: id, error: null };
      }
      if (name === "record_pdf_download" || name === "pdf_downloads_left") {
        const max = plan === "free" ? 3 : null;
        const monthStart = new Date(); monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);
        const used = db.tables.pdf_downloads.filter((r) => r.user_id === uid && Date.parse(String(r.created_at)) >= monthStart.getTime()).length;
        if (name === "pdf_downloads_left") return { data: max === null ? null : Math.max(0, max - used), error: null };
        if (max !== null && used >= max) return { data: null, error: { code: "P0001", message: "download_limit", hint: String(max) } };
        const own = db.tables.resumes.some((r) => r.id === args.p_resume && r.user_id === uid);
        db.tables.pdf_downloads.push({ id: newId(), user_id: uid, resume_id: own ? args.p_resume : null, created_at: now() });
        return { data: max === null ? null : max - used - 1, error: null };
      }
      const row = db.tables.ai_usage.find((r) => r.id === args.p_usage && r.user_id === uid && r.status === "pending");
      if (!row) return { data: false, error: null };
      row.status = name === "complete_ai_usage" ? "completed" : "refunded";
      return { data: true, error: null };
    }

    // Mirrors the billing functions in migration 20261122000009 (service role only).
    if (name.startsWith("billing_")) {
      if (mode !== "admin") return { data: null, error: { code: "42501", message: "permission denied for function " + name } };
      const T = db.tables;
      const fail = (m: string) => ({ data: null, error: { code: "P0001", message: m } });
      const prices: Record<string, { usd: [number, number]; pkr: [number, number] }> = { premium: { usd: [7, 5], pkr: [1999, 1499] }, pro: { usd: [15, 12], pkr: [3999, 2999] } };
      const charge = (plan: string, interval: string, cur: string) => { const p = prices[plan]; if (!p) return 0; const [m, y] = cur === "PKR" ? p.pkr : p.usd; return interval === "yearly" ? y * 12 : m; };
      const subOf = (uid: unknown) => T.subscriptions.find((x) => x.user_id === uid)!;
      switch (name) {
        case "billing_create_checkout": {
          if (!prices[String(args.p_plan)]) return { data: null, error: { code: "P0002", message: "plan_not_found" } };
          const currency = args.p_provider === "safepay" ? "PKR" : "USD";
          const sub = subOf(args.p_user);
          const running = sub.plan !== "free" && sub.current_period_end && Date.parse(String(sub.current_period_end)) > Date.now() && ["stripe", "safepay"].includes(String(sub.provider));
          let kind = "new";
          if (running) {
            if (sub.plan === args.p_plan && sub.billing_interval === args.p_interval) {
              if (sub.provider === "stripe" && !sub.cancel_at_period_end && sub.status !== "past_due") return fail("already_subscribed");
              kind = "renewal";
            } else kind = (prices[String(args.p_plan)].usd[args.p_interval === "yearly" ? 1 : 0]) > (prices[String(sub.plan)]?.usd[sub.billing_interval === "yearly" ? 1 : 0] ?? 0) ? "upgrade" : "downgrade";
          }
          T.checkout_sessions.filter((c) => c.user_id === args.p_user && c.status === "pending").forEach((c) => (c.status = "canceled"));
          const row = { id: newId(), user_id: args.p_user, plan: args.p_plan, billing_interval: args.p_interval, kind, provider: args.p_provider, amount: charge(String(args.p_plan), String(args.p_interval), currency), currency, status: "pending", provider_ref: null, provider_subscription_id: null, failure_reason: null, created_at: now() };
          T.checkout_sessions.push(row);
          return { data: { id: row.id, plan: row.plan, plan_name: String(row.plan), interval: row.billing_interval, kind, amount: row.amount, currency, starts_at: ["renewal", "downgrade"].includes(kind) ? sub.current_period_end : now(), provider_customer_id: sub.provider_customer_id ?? null, current_provider: sub.provider ?? "", current_provider_subscription_id: sub.provider_subscription_id ?? null }, error: null };
        }
        case "billing_attach_ref": {
          const c = T.checkout_sessions.find((x) => x.id === args.p_checkout && x.status === "pending" && !x.provider_ref);
          if (!c || T.checkout_sessions.some((x) => x.provider_ref === args.p_ref)) return fail("checkout_not_pending");
          c.provider_ref = args.p_ref;
          return { data: null, error: null };
        }
        case "billing_claim_event": {
          const e = T.payment_events.find((x) => x.provider === args.p_provider && x.event_id === args.p_event_id);
          if (!e) { T.payment_events.push({ provider: args.p_provider, event_id: args.p_event_id, event_type: args.p_type, processed_at: null }); return { data: true, error: null }; }
          return { data: false, error: null };
        }
        case "billing_finish_event": { const e = T.payment_events.find((x) => x.provider === args.p_provider && x.event_id === args.p_event_id); if (e) Object.assign(e, { processed_at: now(), result: args.p_result }); return { data: null, error: null }; }
        case "billing_release_event": { T.payment_events = T.payment_events.filter((x) => !(x.provider === args.p_provider && x.event_id === args.p_event_id && !x.processed_at)); return { data: null, error: null }; }
        case "billing_apply_payment": {
          const c = T.checkout_sessions.find((x) => x.id === args.p_checkout);
          if (!c) return { data: null, error: { code: "P0002", message: "checkout_not_found" } };
          const dup = T.payments.find((p) => p.provider_payment_id === args.p_payment_ref);
          if (dup) return { data: { status: "duplicate", invoice_number: T.invoices.find((i) => i.payment_id === dup.id)?.number ?? null }, error: null };
          if (Math.round(Number(args.p_amount) * 100) !== Math.round(Number(c.amount) * 100) || String(args.p_currency).toUpperCase() !== c.currency) return fail("amount_mismatch");
          if (c.status === "paid" && c.provider !== "stripe") return fail("checkout_already_paid");
          const sub = subOf(c.user_id);
          if (c.status === "paid" && sub.provider_subscription_id !== args.p_provider_subscription_id) return fail("stale_subscription");
          const prev = sub.provider === "stripe" && sub.provider_subscription_id && sub.provider_subscription_id !== args.p_provider_subscription_id ? sub.provider_subscription_id : null;
          const ends = args.p_period_end ?? new Date(Date.now() + (c.billing_interval === "yearly" ? 365 : 30) * 864e5).toISOString();
          const pay = { id: newId(), user_id: c.user_id, plan: c.plan, amount: Number(args.p_amount), currency: c.currency, status: "succeeded", provider: c.provider, provider_payment_id: args.p_payment_ref, checkout_id: c.id, created_at: now() };
          T.payments.push(pay);
          Object.assign(c, { status: "paid", provider_subscription_id: args.p_provider_subscription_id ?? c.provider_subscription_id });
          Object.assign(sub, { plan: c.plan, status: "active", billing_interval: c.billing_interval, current_period_end: ends, provider: c.provider, provider_subscription_id: c.provider === "stripe" ? args.p_provider_subscription_id ?? sub.provider_subscription_id : null, provider_customer_id: args.p_provider_customer_id ?? sub.provider_customer_id ?? null, cancel_at_period_end: false, scheduled_plan: null });
          const number = `INV-2026-${String(T.invoices.length + 1).padStart(6, "0")}`;
          T.invoices.push({ id: newId(), number, user_id: c.user_id, payment_id: pay.id, amount: pay.amount, currency: pay.currency });
          return { data: { status: "applied", invoice_number: number, scheduled: false, stripe_cancel_now: prev, stripe_cancel_at_period_end: null }, error: null };
        }
        case "billing_record_failure": {
          const c = T.checkout_sessions.find((x) => x.id === args.p_checkout);
          if (!c) return { data: null, error: { code: "P0002", message: "checkout_not_found" } };
          if (T.payments.some((p) => p.provider_payment_id === args.p_payment_ref)) return { data: null, error: null };
          T.payments.push({ id: newId(), user_id: c.user_id, plan: c.plan, amount: c.amount, currency: c.currency, status: "failed", provider: c.provider, provider_payment_id: args.p_payment_ref, failure_reason: args.p_reason, created_at: now() });
          if (c.status === "pending") Object.assign(c, { status: "failed", failure_reason: args.p_reason });
          const sub = subOf(c.user_id);
          if (args.p_provider_subscription_id && sub.provider_subscription_id === args.p_provider_subscription_id) Object.assign(sub, { status: "past_due", payment_failure_message: args.p_reason });
          return { data: null, error: null };
        }
        case "billing_cancel_checkout": { const c = T.checkout_sessions.find((x) => x.id === args.p_checkout && x.user_id === args.p_user && x.status === "pending"); if (c) c.status = "canceled"; return { data: null, error: null }; }
        case "billing_set_cancel": {
          const sub = subOf(args.p_user);
          if (!sub || !["stripe", "safepay"].includes(String(sub.provider)) || !(Date.parse(String(sub.current_period_end)) > Date.now())) return { data: null, error: { code: "P0002", message: "no_active_subscription" } };
          sub.cancel_at_period_end = args.p_cancel;
          return { data: null, error: null };
        }
        case "billing_mark_scheduled": {
          const c = T.checkout_sessions.find((x) => x.id === args.p_checkout);
          if (!c || !["downgrade", "renewal"].includes(String(c.kind))) return { data: null, error: { code: "P0002", message: "checkout_not_found" } };
          c.provider_subscription_id = args.p_provider_subscription_id;
          Object.assign(subOf(c.user_id), { scheduled_plan: c.plan, cancel_at_period_end: true });
          return { data: null, error: null };
        }
        case "billing_checkout_by_subscription":
        case "billing_checkout_for_subscription": return { data: T.checkout_sessions.find((x) => x.provider === "stripe" && x.provider_subscription_id === args.p_provider_subscription_id)?.id ?? null, error: null };
        case "billing_subscription_ended": { T.subscriptions.filter((x) => x.provider_subscription_id === args.p_provider_subscription_id).forEach((x) => Object.assign(x, { status: "expired", cancel_at_period_end: true })); return { data: null, error: null }; }
        case "billing_sync_cancel_flag": { T.subscriptions.filter((x) => x.provider_subscription_id === args.p_provider_subscription_id).forEach((x) => (x.cancel_at_period_end = args.p_cancel)); return { data: null, error: null }; }
        case "billing_expire_due": return { data: { switched: 0, expired: 0, checkouts_closed: 0 }, error: null };
      }
    }
    // Mirrors the admin functions in migration 20261122000008 (role from user_roles, audit log).
    const rank: Record<string, number> = { support: 1, admin: 2, super_admin: 3 };
    const roleOf = (uid: string | null) => (uid ? (db.tables.user_roles.find((r) => r.user_id === uid)?.role as string | undefined) ?? null : null);
    const suspended = (uid: string | null) => db.tables.profiles.find((p) => p.id === uid)?.account_status === "suspended";
    const myRole = () => (suspended(currentId()) ? null : roleOf(currentId()));
    if (name === "admin_role") return { data: myRole(), error: null };
    if (name === "my_access") {
      // Mirrors public.effective_plan: paid period end + grace period decide, not the status alone.
      const uid = currentId();
      if (!uid) return { data: null, error: null };
      const sub = db.tables.subscriptions.find((x) => x.user_id === uid);
      const end = sub?.current_period_end ? Date.parse(String(sub.current_period_end)) : null;
      const ok = sub && ((["active", "trialing"].includes(String(sub.status)) && (end === null || end > Date.now())) || (sub.status === "past_due" && end !== null && end + 3 * 864e5 > Date.now()));
      return { data: { plan: ok ? String(sub!.plan) : "free", account_status: suspended(uid) ? "suspended" : "active", role: myRole() }, error: null };
    }
    if (name === "is_admin") return { data: (rank[myRole() ?? ""] ?? 0) >= rank[String(args.p_min ?? args.min_role ?? "support")], error: null };
    const needs: Record<string, string> = {
      admin_overview: "support", admin_timeseries: "support", admin_list_users: "support", admin_user_detail: "support", admin_ai_report: "support", admin_plan_report: "support",
      admin_list_subscriptions: "support", admin_list_payments: "support", admin_log: "support",
      admin_set_account_status: "admin", admin_update_subscription: "admin", admin_upsert_template: "admin", admin_upsert_category: "admin", admin_delete_category: "admin", admin_upsert_cover_letter_template: "admin",
      admin_set_role: "super_admin", admin_upsert_plan: "super_admin", admin_update_settings: "super_admin", admin_mark_refunded: "super_admin",
    };
    if (name in needs) {
      if (mode === "stateless" || (rank[myRole() ?? ""] ?? 0) < rank[needs[name]]) return { data: null, error: { code: "42501", message: "not_authorized" } };
      const me = currentId()!;
      const log = (action: string, target: unknown, details: unknown = {}) => db.tables.admin_audit_log.push({ id: db.tables.admin_audit_log.length + 1, admin_id: me, admin_role: myRole(), action, target_id: target, details, created_at: now() });
      const target = String(args.p_user ?? "");
      if (["admin_set_account_status", "admin_set_role"].includes(name)) {
        if (target === me) return { data: null, error: { code: "P0001", message: "cannot_change_self" } };
        if (!db.users.some((u) => u.id === target)) return { data: null, error: { code: "P0001", message: "user_not_found" } };
      }
      if (name === "admin_set_account_status") {
        if ((rank[roleOf(target) ?? ""] ?? 0) >= rank[myRole()!]) return { data: null, error: { code: "42501", message: "not_authorized" } };
        const p = db.tables.profiles.find((x) => x.id === target);
        if (p) Object.assign(p, { account_status: args.p_status, suspended_reason: args.p_reason });
        log(args.p_status === "suspended" ? "user.suspend" : "user.reactivate", target, { reason: args.p_reason });
        return { data: null, error: null };
      }
      if (name === "admin_set_role") {
        db.tables.user_roles = db.tables.user_roles.filter((r) => r.user_id !== target);
        if (args.p_role) db.tables.user_roles.push({ user_id: target, role: args.p_role });
        log("user.role", target, { to: args.p_role });
        return { data: null, error: null };
      }
      if (name === "admin_update_subscription") {
        const sub = db.tables.subscriptions.find((x) => x.user_id === target);
        if (sub) Object.assign(sub, { plan: args.p_plan, status: args.p_status });
        else db.tables.subscriptions.push({ user_id: target, plan: args.p_plan, status: args.p_status });
        log("subscription.update", target, args);
        return { data: null, error: null };
      }
      if (name === "admin_update_settings") {
        Object.assign(db.tables.platform_settings[0], args.p_settings as object);
        log("settings.update", "1", args.p_settings);
        return { data: null, error: null };
      }
      if (name === "admin_user_detail") {
        const u = db.users.find((x) => x.id === target);
        return { data: u ? { id: u.id, email: u.email, role: roleOf(u.id) } : null, error: null };
      }
      if (name === "admin_mark_refunded") {
        const pay = db.tables.payments.find((x) => x.id === args.p_payment);
        if (!pay) return { data: null, error: { code: "P0002", message: "payment_not_found" } };
        if (pay.status !== "succeeded") return { data: null, error: { code: "P0001", message: "not_refundable" } };
        pay.status = "refunded";
        if (args.p_end_plan) Object.assign(db.tables.subscriptions.find((x) => x.user_id === pay.user_id)!, { plan: "free", status: "canceled" });
        log("payment.refund", pay.user_id, {});
        return { data: null, error: null };
      }
      if (name === "admin_log") { log(String(args.p_action), args.p_target_id, args.p_details); return { data: null, error: null }; }
      if (name.startsWith("admin_upsert") || name === "admin_delete_category") { log(name, null, args); return { data: null, error: null }; }
      if (name === "admin_overview") return { data: { total_users: db.users.length }, error: null };
      return { data: [], error: null };
    }
    if (name !== "template_popularity") return { data: null, error: { message: "unknown function" } };
    const score: Record<string, number> = {};
    for (const r of db.tables.user_template_selections) score[String(r.template_slug)] = (score[String(r.template_slug)] ?? 0) + 2;
    for (const r of db.tables.saved_templates) score[String(r.template_slug)] = (score[String(r.template_slug)] ?? 0) + 1;
    return { data: Object.entries(score).map(([template_slug, s]) => ({ template_slug, score: s })), error: null };
  }
  return { auth, from, storage, rpc };
}

// @supabase/ssr
export function createServerClient(_url: string, _key: string, opts: { cookies: NonNullable<Adapter> }) { return makeClient(opts.cookies, "user"); }
export function createBrowserClient() { return makeClient(null, "stateless"); }
// @supabase/supabase-js
export function createClient(_url: string, key: string) { return makeClient(null, key === SERVICE_KEY ? "admin" : "stateless"); }
