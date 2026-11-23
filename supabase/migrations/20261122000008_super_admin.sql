-- =====================================================================
-- ResumeNest — Phase 11: Super Admin
--
-- Security model
--   * Admin roles live in public.user_roles (super_admin > admin > support).
--     Nobody can write that table directly; only public.admin_set_role()
--     (super admins) and the SQL editor (to create the first super admin).
--   * Admins READ other users' data through RLS policies that call is_admin().
--   * Admins CHANGE data only through SECURITY DEFINER functions named admin_*.
--     Every one of them checks the role first and writes to admin_audit_log
--     in the same transaction (no change without an audit entry).
--   * admin_audit_log is append-only: no update/delete grants for anyone.
--   * Deleting / banning auth users needs the service role and happens in the
--     server (src/app/admin/actions.ts) after the same role check, then logged.
--
--   Role abilities
--     support      read-only (dashboard, users, reports, logs)
--     admin        + suspend/reactivate users, change subscriptions,
--                    manage templates, categories, cover letter templates
--     super_admin  + roles, delete users, plans & pricing, platform settings
-- =====================================================================

-- ---------------------------------------------------------------------
-- Roles
-- ---------------------------------------------------------------------
create table public.user_roles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  role        text not null check (role in ('support', 'admin', 'super_admin')),
  granted_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);
revoke all on public.user_roles from anon, authenticated;
alter table public.user_roles enable row level security;

create or replace function public.admin_role(p_user uuid default auth.uid())
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.user_roles where user_id = p_user
$$;

create or replace function public.role_rank(p_role text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_role when 'super_admin' then 3 when 'admin' then 2 when 'support' then 1 else 0 end
$$;

/** True when the signed-in user has at least this admin role. */
create or replace function public.is_admin(p_min text default 'support')
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.role_rank(public.admin_role(auth.uid())) >= public.role_rank(p_min)
$$;

/** Raises 'not_authorized' unless the signed-in user has at least this role. */
create or replace function public.require_admin(p_min text default 'support')
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin(p_min) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.admin_role(uuid) from public, anon;
grant execute on function public.admin_role(uuid) to authenticated;
revoke all on function public.is_admin(text) from public, anon;
grant execute on function public.is_admin(text) to authenticated;
revoke all on function public.require_admin(text) from public, anon, authenticated;

-- Users can see their OWN role (so the app knows whether to show the admin link).
create policy "Users can see their own role" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));
create policy "Admins can see all roles" on public.user_roles for select to authenticated using (public.is_admin('support'));
grant select on public.user_roles to authenticated;

-- ---------------------------------------------------------------------
-- Audit log (append-only)
-- ---------------------------------------------------------------------
create table public.admin_audit_log (
  id           bigint generated always as identity primary key,
  admin_id     uuid references auth.users (id) on delete set null,
  admin_email  text not null default '',
  admin_role   text not null default '',
  action       text not null check (char_length(action) between 1 and 80),
  target_type  text not null default '' check (char_length(target_type) <= 40),
  target_id    text not null default '' check (char_length(target_id) <= 120),
  details      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
revoke all on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;
alter table public.admin_audit_log enable row level security;
create policy "Admins can read the audit log" on public.admin_audit_log for select to authenticated using (public.is_admin('support'));

create or replace function public.write_audit(p_action text, p_target_type text, p_target_id text, p_details jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.admin_audit_log (admin_id, admin_email, admin_role, action, target_type, target_id, details)
  values (
    auth.uid(),
    coalesce((select email from auth.users where id = auth.uid()), ''),
    coalesce(public.admin_role(auth.uid()), ''),
    p_action, coalesce(p_target_type, ''), coalesce(p_target_id, ''), coalesce(p_details, '{}'::jsonb)
  );
end;
$$;
revoke all on function public.write_audit(text, text, text, jsonb) from public, anon, authenticated;

/** For actions done outside the database (ban / delete via the auth admin API). Admins only. */
create or replace function public.admin_log(p_action text, p_target_type text, p_target_id text, p_details jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin('support');
  perform public.write_audit(p_action, p_target_type, p_target_id, p_details);
end;
$$;
revoke all on function public.admin_log(text, text, text, jsonb) from public, anon;
grant execute on function public.admin_log(text, text, text, jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- Account status (suspend / reactivate)
-- ---------------------------------------------------------------------
alter table public.profiles
  add column account_status text not null default 'active' check (account_status in ('active', 'suspended')),
  add column suspended_at timestamptz,
  add column suspended_reason text check (suspended_reason is null or char_length(suspended_reason) <= 300);
-- (users still can't change these: their update grant covers only full_name, avatar_url, country)

-- ---------------------------------------------------------------------
-- Plans (prices, features and limits) — editable by super admins
-- ---------------------------------------------------------------------
create table public.plans (
  id                 text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  name               text not null check (char_length(name) between 1 and 40),
  tagline            text not null default '' check (char_length(tagline) <= 120),
  tier               text not null check (tier in ('free', 'premium', 'pro')),
  price_monthly      numeric(10, 2) not null default 0 check (price_monthly >= 0),
  price_yearly       numeric(10, 2) not null default 0 check (price_yearly >= 0),
  currency           text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  features           jsonb not null default '[]'::jsonb check (jsonb_typeof(features) = 'array'),
  resume_limit       integer check (resume_limit is null or resume_limit >= 0),
  pdf_monthly_limit  integer check (pdf_monthly_limit is null or pdf_monthly_limit >= 0),
  ai_daily_limit     integer not null default 0 check (ai_daily_limit between 0 and 10000),
  is_public          boolean not null default true,
  is_active          boolean not null default true,
  highlighted        boolean not null default false,
  badge              text not null default '' check (char_length(badge) <= 30),
  sort_order         integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create trigger plans_set_updated_at before update on public.plans for each row execute function public.set_updated_at();

-- Base plans keep their tier, stay active, and the Free plan stays free (sign-up depends on it).
create or replace function public.protect_base_plans()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.id in ('free', 'premium', 'pro') then
    if new.id <> old.id or new.tier <> old.tier then raise exception 'base_plan_locked' using errcode = 'P0001'; end if;
    if not new.is_active then raise exception 'base_plan_locked' using errcode = 'P0001'; end if;
  end if;
  if old.id = 'free' and (new.price_monthly <> 0 or new.price_yearly <> 0) then
    raise exception 'free_plan_must_be_free' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger plans_protect_base before update on public.plans for each row execute function public.protect_base_plans();

insert into public.plans (id, name, tagline, tier, price_monthly, price_yearly, features, resume_limit, pdf_monthly_limit, ai_daily_limit, highlighted, badge, sort_order) values
  ('free', 'Free', 'Make your first CV.', 'free', 0, 0,
   '["14 free templates", "1 CV saved to your account", "Basic customization", "3 PDF downloads a month", "ATS score and job keyword check"]', 1, 3, 0, false, '', 1),
  ('premium', 'Premium', 'Everything you need to get hired.', 'premium', 7, 5,
   '["All templates, including premium", "Unlimited CVs", "Unlimited PDF downloads", "Advanced customization", "AI writing tools: summary, achievements, skills, improve text"]', null, null, 60, true, 'Most Popular', 2),
  ('pro', 'Pro', 'For serious career moves.', 'pro', 15, 12,
   '["Everything in Premium", "AI Resume Generator", "AI cover letters", "AI recruiter review for each job", "Priority support"]', null, null, 200, false, '', 3);

alter table public.plans enable row level security;
revoke all on public.plans from anon, authenticated;
grant select on public.plans to anon, authenticated;
create policy "Anyone can read active plans" on public.plans for select to anon, authenticated using (is_active or public.is_admin('support'));

-- Subscriptions now point at a plan row (any plan, not just the three names).
alter table public.subscriptions drop constraint if exists subscriptions_plan_check;
alter table public.subscriptions add constraint subscriptions_plan_fkey foreign key (plan) references public.plans (id) on update cascade;
alter table public.subscriptions
  add column billing_interval text not null default 'monthly' check (billing_interval in ('monthly', 'yearly')),
  add column canceled_at timestamptz;

/** The plan that counts right now (canceled / unpaid / missing = 'free'). */
create or replace function public.effective_plan(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select s.plan from public.subscriptions s join public.plans p on p.id = s.plan
      where s.user_id = p_user and s.status in ('active', 'trialing') and p.is_active),
    'free')
$$;
revoke all on function public.effective_plan(uuid) from public, anon, authenticated;

create or replace function public.plan_tier(p_plan text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select tier from public.plans where id = p_plan), 'free')
$$;

-- Limits now come from the plans table.
create or replace function public.resume_limit(plan text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select p.resume_limit from public.plans p where p.id = coalesce(plan, 'free')
  union all select 1 where not exists (select 1 from public.plans where id = coalesce(plan, 'free'))
  limit 1
$$;

create or replace function public.pdf_download_limit(plan text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select p.pdf_monthly_limit from public.plans p where p.id = coalesce(plan, 'free')
  union all select 3 where not exists (select 1 from public.plans where id = coalesce(plan, 'free'))
  limit 1
$$;

create or replace function public.ai_daily_limit(plan text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select ai_daily_limit from public.plans where id = plan), 0)
$$;

/** What the signed-in user's plan allows (used by the app instead of reading plan names). */
create or replace function public.my_access()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'plan', p.id, 'plan_name', p.name, 'tier', p.tier,
    'resume_limit', p.resume_limit, 'pdf_monthly_limit', p.pdf_monthly_limit, 'ai_daily_limit', p.ai_daily_limit,
    'account_status', coalesce((select account_status from public.profiles where id = auth.uid()), 'active'),
    'role', public.admin_role(auth.uid()))
  from public.plans p where p.id = public.effective_plan(auth.uid())
$$;
revoke all on function public.my_access() from public, anon;
grant execute on function public.my_access() to authenticated;

-- Premium templates: decided by the plan's tier.
create or replace function public.enforce_template_access()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  template_premium boolean;
  template_active boolean;
begin
  select is_premium, is_active into template_premium, template_active from public.templates where slug = new.template_slug;
  if template_active is distinct from true then
    raise exception 'template_unavailable' using errcode = 'P0001';
  end if;
  if template_premium and public.plan_tier(public.effective_plan(new.user_id)) not in ('premium', 'pro') then
    raise exception 'premium_required' using errcode = 'P0001';
  end if;
  if tg_op = 'INSERT' or new.template_slug is distinct from old.template_slug then
    new.selected_at = now();
  end if;
  return new;
end;
$$;

-- CV limit: from the user's plan.
create or replace function public.enforce_resume_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_resumes integer;
  existing integer;
begin
  perform pg_advisory_xact_lock(hashtext('resumes:' || new.user_id::text));
  max_resumes := public.resume_limit(public.effective_plan(new.user_id));
  if max_resumes is not null then
    select count(*) into existing from public.resumes where user_id = new.user_id;
    if existing >= max_resumes then
      raise exception 'resume_limit' using errcode = 'P0001', hint = max_resumes::text;
    end if;
  end if;
  return new;
end;
$$;

-- Downloads: from the user's plan.
create or replace function public.record_pdf_download(p_resume uuid default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  max_downloads integer;
  used integer;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if p_resume is not null and not exists (select 1 from public.resumes r where r.id = p_resume and r.user_id = uid) then
    p_resume := null;
  end if;
  max_downloads := public.pdf_download_limit(public.effective_plan(uid));
  perform pg_advisory_xact_lock(hashtext('pdf:' || uid::text));
  if max_downloads is not null then
    select count(*) into used from public.pdf_downloads where user_id = uid and created_at >= date_trunc('month', now());
    if used >= max_downloads then
      raise exception 'download_limit' using errcode = 'P0001', hint = max_downloads::text;
    end if;
  end if;
  insert into public.pdf_downloads (user_id, resume_id) values (uid, p_resume);
  return case when max_downloads is null then null else max_downloads - coalesce(used, 0) - 1 end;
end;
$$;

-- ---------------------------------------------------------------------
-- Platform settings (one row). Public read: nothing secret is stored here.
-- The AI API key stays in server environment variables, never in the database.
-- ---------------------------------------------------------------------
create table public.platform_settings (
  id                          integer primary key default 1 check (id = 1),
  app_name                    text not null default 'ResumeNest' check (char_length(app_name) between 1 and 60),
  short_name                  text not null default 'ResumeNest' check (char_length(short_name) between 1 and 30),
  tagline                     text not null default 'AI-powered resumes that open doors' check (char_length(tagline) <= 120),
  support_email               text not null default 'support@example.com' check (char_length(support_email) <= 200),
  logo_url                    text check (logo_url is null or char_length(logo_url) <= 500),
  maintenance_mode            boolean not null default false,
  maintenance_message         text not null default 'We are making some improvements. Please check back soon.' check (char_length(maintenance_message) <= 300),
  announcement_active         boolean not null default false,
  announcement_text           text not null default '' check (char_length(announcement_text) <= 200),
  announcement_tone           text not null default 'info' check (announcement_tone in ('info', 'success', 'warning')),
  announcement_link           text not null default '' check (char_length(announcement_link) <= 300),
  ai_enabled                  boolean not null default true,
  ai_model_override           text not null default '' check (char_length(ai_model_override) <= 80),
  ai_input_cost_per_million   numeric(10, 4) not null default 0 check (ai_input_cost_per_million >= 0),
  ai_output_cost_per_million  numeric(10, 4) not null default 0 check (ai_output_cost_per_million >= 0),
  ai_alert_daily_requests     integer not null default 40 check (ai_alert_daily_requests between 1 and 100000),
  updated_at                  timestamptz not null default now(),
  updated_by                  uuid references auth.users (id) on delete set null
);
insert into public.platform_settings (id) values (1);
alter table public.platform_settings enable row level security;
revoke all on public.platform_settings from anon, authenticated;
grant select on public.platform_settings to anon, authenticated;
create policy "Anyone can read platform settings" on public.platform_settings for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------
-- Template categories
-- ---------------------------------------------------------------------
create table public.template_categories (
  name        text primary key check (char_length(btrim(name)) between 2 and 40),
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
insert into public.template_categories (name, sort_order) values
  ('Professional', 1), ('Modern', 2), ('Minimal', 3), ('Executive', 4), ('Creative', 5),
  ('Corporate', 6), ('Student & Graduate', 7), ('Experienced Professional', 8), ('Technology & IT', 9), ('Academic', 10);
alter table public.templates drop constraint if exists templates_category_check;
alter table public.templates add constraint templates_category_fkey foreign key (category) references public.template_categories (name) on update cascade;
alter table public.template_categories enable row level security;
revoke all on public.template_categories from anon, authenticated;
grant select on public.template_categories to anon, authenticated;
create policy "Anyone can read categories" on public.template_categories for select to anon, authenticated using (true);

-- Admins can see inactive templates too.
create policy "Admins can read all templates" on public.templates for select to authenticated using (public.is_admin('support'));

-- ---------------------------------------------------------------------
-- Cover letter templates (starting points for the Cover Letters page)
-- ---------------------------------------------------------------------
create table public.cover_letter_templates (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 2 and 60),
  description text not null default '' check (char_length(description) <= 200),
  body        text not null check (char_length(body) between 20 and 6000),
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger cover_letter_templates_set_updated_at before update on public.cover_letter_templates for each row execute function public.set_updated_at();
insert into public.cover_letter_templates (name, description, body, sort_order) values
  ('Classic', 'Formal and safe for any industry.',
   E'Dear Hiring Manager,\n\nI am writing to apply for the {{job_title}} position at {{company}}. [One sentence on why this role and company interest you.]\n\nIn my recent work, [describe one or two achievements that match the job, with numbers if you have them]. I am confident these skills would help {{company}} [goal from the job description].\n\nThank you for considering my application. I would welcome the chance to discuss how I can contribute to your team.\n\nSincerely,\n{{name}}', 1),
  ('Career change', 'For moving into a new field.',
   E'Dear Hiring Manager,\n\nI am excited to apply for the {{job_title}} role at {{company}}. After [years] in [previous field], I am moving into [new field], and this role is a natural next step.\n\nThe skills I built — [transferable skill 1], [transferable skill 2] — carry over directly. Recently I [course, project or result that shows the new skill].\n\nI would love to bring this mix of experience to {{company}}. Thank you for your time.\n\nKind regards,\n{{name}}', 2),
  ('Fresh graduate', 'For students and first jobs.',
   E'Dear Hiring Manager,\n\nAs a recent [degree] graduate from [university], I am keen to start my career as a {{job_title}} at {{company}}.\n\nDuring my studies I [project, internship or achievement], which taught me [skill]. I also [activity that shows teamwork or leadership].\n\nI am eager to learn and contribute, and I would be grateful for the chance to discuss the role.\n\nSincerely,\n{{name}}', 3);
alter table public.cover_letter_templates enable row level security;
revoke all on public.cover_letter_templates from anon, authenticated;
grant select on public.cover_letter_templates to authenticated;
create policy "Signed-in users can read active cover letter templates" on public.cover_letter_templates for select to authenticated using (is_active or public.is_admin('support'));

-- ---------------------------------------------------------------------
-- Payments (filled by the payment integration; empty until then)
-- ---------------------------------------------------------------------
create table public.payments (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid references auth.users (id) on delete set null,
  plan                  text references public.plans (id) on update cascade on delete set null,
  amount                numeric(10, 2) not null check (amount >= 0),
  currency              text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  status                text not null check (status in ('succeeded', 'failed', 'refunded', 'pending')),
  provider              text not null default '' check (char_length(provider) <= 40),
  provider_payment_id   text unique,
  failure_reason        text check (failure_reason is null or char_length(failure_reason) <= 300),
  created_at            timestamptz not null default now()
);
create index payments_created_idx on public.payments (created_at desc);
create index payments_user_idx on public.payments (user_id, created_at desc);
alter table public.payments enable row level security;
revoke all on public.payments from anon, authenticated;
grant select on public.payments to authenticated;
create policy "Users can see their own payments" on public.payments for select to authenticated using (user_id = (select auth.uid()));
create policy "Admins can see all payments" on public.payments for select to authenticated using (public.is_admin('support'));

-- ---------------------------------------------------------------------
-- AI usage: tokens and model, for cost tracking
-- ---------------------------------------------------------------------
alter table public.ai_usage
  add column input_tokens integer check (input_tokens is null or input_tokens between 0 and 10000000),
  add column output_tokens integer check (output_tokens is null or output_tokens between 0 and 10000000),
  add column model text check (model is null or char_length(model) <= 80);

drop function if exists public.complete_ai_usage(uuid);
create or replace function public.complete_ai_usage(p_usage uuid, p_input integer default null, p_output integer default null, p_model text default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.ai_usage
     set status = 'completed', finished_at = now(),
         input_tokens = least(greatest(p_input, 0), 10000000),
         output_tokens = least(greatest(p_output, 0), 10000000),
         model = left(p_model, 80)
   where id = p_usage and user_id = auth.uid() and status = 'pending';
  return found;
end;
$$;
revoke all on function public.complete_ai_usage(uuid, integer, integer, text) from public, anon;
grant execute on function public.complete_ai_usage(uuid, integer, integer, text) to authenticated;

-- AI requests: plan tier decides access; AI can be switched off platform-wide.
create or replace function public.start_ai_request(p_feature text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  plan text;
  tier text;
  needed text := public.ai_feature_plan(p_feature);
  used integer;
  usage_id uuid;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if needed is null then raise exception 'unknown_feature' using errcode = '22023'; end if;
  if not (select ai_enabled from public.platform_settings where id = 1) then
    raise exception 'ai_disabled' using errcode = 'P0001';
  end if;
  if (select account_status from public.profiles where id = uid) = 'suspended' then
    raise exception 'account_suspended' using errcode = '42501';
  end if;
  plan := public.effective_plan(uid);
  tier := public.plan_tier(plan);
  if not (tier = 'pro' or (needed = 'premium' and tier = 'premium')) then
    raise exception 'ai_plan_required' using errcode = 'P0001', hint = needed;
  end if;
  perform pg_advisory_xact_lock(hashtext('ai:' || uid::text));
  select count(*) into used from public.ai_usage
   where user_id = uid and status <> 'refunded' and created_at > now() - interval '24 hours';
  if used >= public.ai_daily_limit(plan) then
    raise exception 'ai_daily_limit' using errcode = 'P0001';
  end if;
  insert into public.ai_usage (user_id, feature) values (uid, p_feature) returning id into usage_id;
  return usage_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Admin read access (RLS) to users' data
-- ---------------------------------------------------------------------
create policy "Admins can read profiles" on public.profiles for select to authenticated using (public.is_admin('support'));
create policy "Admins can read subscriptions" on public.subscriptions for select to authenticated using (public.is_admin('support'));
create policy "Admins can read activity" on public.user_activity for select to authenticated using (public.is_admin('support'));
create policy "Admins can read onboarding" on public.user_onboarding for select to authenticated using (public.is_admin('support'));
create policy "Admins can read AI usage" on public.ai_usage for select to authenticated using (public.is_admin('support'));
create policy "Admins can read downloads" on public.pdf_downloads for select to authenticated using (public.is_admin('support'));
-- (CV content and cover letters stay private: admins see counts only, through the functions below.)

-- ---------------------------------------------------------------------
-- Admin reporting functions (read; support and up)
-- ---------------------------------------------------------------------
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  perform public.require_admin('support');
  with subs as (
    select s.*, p.tier, p.price_monthly, p.price_yearly,
           (s.status in ('active', 'trialing') and p.is_active) as counts
      from public.subscriptions s join public.plans p on p.id = s.plan
  )
  select jsonb_build_object(
    'total_users',          (select count(*) from auth.users),
    'active_users_30d',     (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'new_users_30d',        (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'new_users_7d',         (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'suspended_users',      (select count(*) from public.profiles where account_status = 'suspended'),
    'paid_subscriptions',   (select count(*) from subs where counts and tier <> 'free'),
    'free_users',           (select count(*) from auth.users u where public.plan_tier(public.effective_plan(u.id)) = 'free'),
    'premium_subscribers',  (select count(*) from subs where counts and tier = 'premium'),
    'pro_subscribers',      (select count(*) from subs where counts and tier = 'pro'),
    'canceled_subscriptions', (select count(*) from public.subscriptions where status = 'canceled' and plan <> 'free'),
    'past_due_subscriptions', (select count(*) from public.subscriptions where status = 'past_due'),
    'mrr',                  (select coalesce(sum(case when billing_interval = 'yearly' then price_yearly else price_monthly end), 0) from subs where counts and tier <> 'free'),
    'payments_total',       (select count(*) from public.payments),
    'payments_succeeded',   (select count(*) from public.payments where status = 'succeeded'),
    'payments_failed',      (select count(*) from public.payments where status = 'failed'),
    'revenue_total',        (select coalesce(sum(amount), 0) from public.payments where status = 'succeeded'),
    'revenue_30d',          (select coalesce(sum(amount), 0) from public.payments where status = 'succeeded' and created_at > now() - interval '30 days'),
    'resumes_total',        (select count(*) from public.resumes),
    'cover_letters_total',  (select count(*) from public.cover_letters),
    'ai_requests_30d',      (select count(*) from public.ai_usage where status = 'completed' and created_at > now() - interval '30 days'),
    'pdf_downloads_30d',    (select count(*) from public.pdf_downloads where created_at > now() - interval '30 days'),
    'payment_provider_connected', exists (select 1 from public.payments)
  ) into result;
  return result;
end;
$$;

/** Daily series for charts. metric: signups | active | revenue | ai | downloads | resumes */
create or replace function public.admin_timeseries(p_metric text, p_days integer default 30)
returns table (day date, value numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  days integer := least(greatest(coalesce(p_days, 30), 7), 365);
begin
  perform public.require_admin('support');
  return query
  with series as (select generate_series(current_date - (days - 1), current_date, interval '1 day')::date as d)
  select s.d,
    case p_metric
      when 'signups'   then (select count(*)::numeric from auth.users u where u.created_at::date = s.d)
      when 'active'    then (select count(distinct a.user_id)::numeric from public.user_activity a where a.created_at::date = s.d)
      when 'revenue'   then (select coalesce(sum(p.amount), 0) from public.payments p where p.status = 'succeeded' and p.created_at::date = s.d)
      when 'ai'        then (select count(*)::numeric from public.ai_usage a where a.status = 'completed' and a.created_at::date = s.d)
      when 'downloads' then (select count(*)::numeric from public.pdf_downloads p where p.created_at::date = s.d)
      when 'resumes'   then (select count(*)::numeric from public.resumes r where r.created_at::date = s.d)
      else 0
    end
  from series s order by s.d;
end;
$$;

/** Users table: search by name/email, filter by plan / status / role. */
create or replace function public.admin_list_users(
  p_search text default '', p_plan text default '', p_status text default '', p_role text default '',
  p_limit integer default 25, p_offset integer default 0)
returns table (
  id uuid, email text, full_name text, country text, created_at timestamptz, last_sign_in_at timestamptz,
  email_confirmed boolean, account_status text, plan text, subscription_status text, role text,
  resume_count bigint, ai_requests_30d bigint, total_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := '%' || lower(left(coalesce(p_search, ''), 100)) || '%';
begin
  perform public.require_admin('support');
  return query
  with base as (
    select u.id, u.email::text as email, coalesce(p.full_name, '') as full_name, p.country, u.created_at, u.last_sign_in_at,
           (u.email_confirmed_at is not null) as email_confirmed,
           coalesce(p.account_status, 'active') as account_status,
           coalesce(s.plan, 'free') as plan, coalesce(s.status, 'active') as subscription_status,
           r.role
      from auth.users u
      left join public.profiles p on p.id = u.id
      left join public.subscriptions s on s.user_id = u.id
      left join public.user_roles r on r.user_id = u.id
     where (lower(u.email) like q or lower(coalesce(p.full_name, '')) like q)
       and (coalesce(p_plan, '') = '' or coalesce(s.plan, 'free') = p_plan)
       and (coalesce(p_status, '') = '' or coalesce(p.account_status, 'active') = p_status)
       and (coalesce(p_role, '') = '' or (p_role = 'user' and r.role is null) or r.role = p_role)
  )
  select b.id, b.email, b.full_name, b.country, b.created_at, b.last_sign_in_at, b.email_confirmed, b.account_status,
         b.plan, b.subscription_status, b.role,
         (select count(*) from public.resumes x where x.user_id = b.id),
         (select count(*) from public.ai_usage x where x.user_id = b.id and x.status = 'completed' and x.created_at > now() - interval '30 days'),
         count(*) over ()
    from base b
   order by b.created_at desc
   limit least(greatest(coalesce(p_limit, 25), 1), 200) offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

/** One user's admin view (no CV or letter content — counts only). */
create or replace function public.admin_user_detail(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  perform public.require_admin('support');
  select jsonb_build_object(
    'id', u.id, 'email', u.email, 'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
    'email_confirmed', u.email_confirmed_at is not null,
    'providers', coalesce(u.raw_app_meta_data -> 'providers', '[]'::jsonb),
    'full_name', coalesce(p.full_name, ''), 'country', p.country, 'avatar_url', p.avatar_url,
    'account_status', coalesce(p.account_status, 'active'), 'suspended_at', p.suspended_at, 'suspended_reason', p.suspended_reason,
    'role', (select role from public.user_roles where user_id = u.id),
    'subscription', (select to_jsonb(s) - 'provider_customer_id' - 'provider_subscription_id' from public.subscriptions s where s.user_id = u.id),
    'effective_plan', public.effective_plan(u.id),
    'onboarding', (select jsonb_build_object('completed', o.completed, 'career_level', o.career_level, 'target_job_title', o.target_job_title) from public.user_onboarding o where o.user_id = u.id),
    'counts', jsonb_build_object(
      'resumes', (select count(*) from public.resumes where user_id = u.id),
      'cover_letters', (select count(*) from public.cover_letters where user_id = u.id),
      'pdf_downloads_month', (select count(*) from public.pdf_downloads where user_id = u.id and created_at >= date_trunc('month', now())),
      'ai_requests_30d', (select count(*) from public.ai_usage where user_id = u.id and status = 'completed' and created_at > now() - interval '30 days'),
      'ai_requests_24h', (select count(*) from public.ai_usage where user_id = u.id and status <> 'refunded' and created_at > now() - interval '24 hours')),
    'activity', coalesce((select jsonb_agg(a order by a.created_at desc) from (select activity_type, description, created_at from public.user_activity where user_id = u.id order by created_at desc limit 30) a), '[]'::jsonb),
    'payments', coalesce((select jsonb_agg(x order by x.created_at desc) from (select amount, currency, status, plan, created_at from public.payments where user_id = u.id order by created_at desc limit 20) x), '[]'::jsonb)
  ) into result
  from auth.users u left join public.profiles p on p.id = u.id
  where u.id = p_user;
  return result;
end;
$$;

/** AI report for a period: totals, per feature, per model, top users, unusual usage. */
create or replace function public.admin_ai_report(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  days integer := least(greatest(coalesce(p_days, 30), 1), 365);
  since timestamptz := now() - make_interval(days => days);
  s public.platform_settings%rowtype;
  result jsonb;
begin
  perform public.require_admin('support');
  select * into s from public.platform_settings where id = 1;
  select jsonb_build_object(
    'days', days,
    'requests', (select count(*) from public.ai_usage where status = 'completed' and created_at > since),
    'failed', (select count(*) from public.ai_usage where status = 'refunded' and created_at > since),
    'input_tokens', (select coalesce(sum(input_tokens), 0) from public.ai_usage where created_at > since),
    'output_tokens', (select coalesce(sum(output_tokens), 0) from public.ai_usage where created_at > since),
    'estimated_cost', (select round(coalesce(sum(input_tokens), 0) / 1000000.0 * s.ai_input_cost_per_million + coalesce(sum(output_tokens), 0) / 1000000.0 * s.ai_output_cost_per_million, 4) from public.ai_usage where created_at > since),
    'cost_rates_set', (s.ai_input_cost_per_million > 0 or s.ai_output_cost_per_million > 0),
    'by_feature', coalesce((select jsonb_agg(f) from (select feature, count(*) filter (where status = 'completed') as requests, count(*) filter (where status = 'refunded') as failed, coalesce(sum(input_tokens), 0) as input_tokens, coalesce(sum(output_tokens), 0) as output_tokens from public.ai_usage where created_at > since group by feature order by count(*) desc) f), '[]'::jsonb),
    'by_model', coalesce((select jsonb_agg(m) from (select coalesce(model, 'unknown') as model, count(*) as requests from public.ai_usage where status = 'completed' and created_at > since group by 1 order by 2 desc) m), '[]'::jsonb),
    'top_users', coalesce((select jsonb_agg(t) from (
        select a.user_id, u.email, public.effective_plan(a.user_id) as plan, count(*) as requests,
               coalesce(sum(a.input_tokens), 0) + coalesce(sum(a.output_tokens), 0) as tokens
          from public.ai_usage a join auth.users u on u.id = a.user_id
         where a.status = 'completed' and a.created_at > since
         group by a.user_id, u.email order by count(*) desc limit 10) t), '[]'::jsonb),
    'unusual', coalesce((select jsonb_agg(x) from (
        select a.user_id, u.email, count(*) as requests_24h, public.effective_plan(a.user_id) as plan
          from public.ai_usage a join auth.users u on u.id = a.user_id
         where a.status <> 'refunded' and a.created_at > now() - interval '24 hours'
         group by a.user_id, u.email having count(*) >= s.ai_alert_daily_requests
         order by count(*) desc limit 20) x), '[]'::jsonb),
    'alert_threshold', s.ai_alert_daily_requests
  ) into result;
  return result;
end;
$$;

/** Plan performance: users, paying users and MRR per plan; conversion rate. */
create or replace function public.admin_plan_report()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  total integer;
  paying integer;
begin
  perform public.require_admin('support');
  select count(*) into total from auth.users;
  select count(*) into paying from auth.users u where public.plan_tier(public.effective_plan(u.id)) <> 'free';
  return jsonb_build_object(
    'total_users', total,
    'paying_users', paying,
    'conversion_rate', case when total = 0 then 0 else round(paying * 100.0 / total, 2) end,
    'plans', coalesce((select jsonb_agg(x order by x.sort_order) from (
      select p.id, p.name, p.tier, p.price_monthly, p.price_yearly, p.is_active, p.is_public, p.sort_order,
        (select count(*) from auth.users u where public.effective_plan(u.id) = p.id) as users,
        (select count(*) from public.subscriptions s where s.plan = p.id and s.status in ('active', 'trialing')) as active_subscriptions,
        (select count(*) from public.subscriptions s where s.plan = p.id and s.status = 'canceled') as canceled,
        (select coalesce(sum(case when s.billing_interval = 'yearly' then p.price_yearly else p.price_monthly end), 0)
           from public.subscriptions s where s.plan = p.id and s.status in ('active', 'trialing') and p.tier <> 'free') as mrr,
        (select coalesce(sum(pay.amount), 0) from public.payments pay where pay.plan = p.id and pay.status = 'succeeded') as revenue
      from public.plans p) x), '[]'::jsonb));
end;
$$;

/** Subscriptions list for admins. */
create or replace function public.admin_list_subscriptions(p_status text default '', p_plan text default '', p_limit integer default 50, p_offset integer default 0)
returns table (user_id uuid, email text, plan text, status text, billing_interval text, current_period_end timestamptz, canceled_at timestamptz, created_at timestamptz, updated_at timestamptz, total_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin('support');
  return query
  select s.user_id, u.email::text, s.plan, s.status, s.billing_interval, s.current_period_end, s.canceled_at, s.created_at, s.updated_at, count(*) over ()
    from public.subscriptions s join auth.users u on u.id = s.user_id
   where (coalesce(p_status, '') = '' or s.status = p_status) and (coalesce(p_plan, '') = '' or s.plan = p_plan)
   order by s.updated_at desc
   limit least(greatest(coalesce(p_limit, 50), 1), 200) offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

/** Payments list for admins. */
create or replace function public.admin_list_payments(p_status text default '', p_limit integer default 50, p_offset integer default 0)
returns table (id uuid, user_id uuid, email text, plan text, amount numeric, currency text, status text, provider text, failure_reason text, created_at timestamptz, total_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin('support');
  return query
  select p.id, p.user_id, u.email::text, p.plan, p.amount, p.currency, p.status, p.provider, p.failure_reason, p.created_at, count(*) over ()
    from public.payments p left join auth.users u on u.id = p.user_id
   where coalesce(p_status, '') = '' or p.status = p_status
   order by p.created_at desc
   limit least(greatest(coalesce(p_limit, 50), 1), 200) offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

-- ---------------------------------------------------------------------
-- Admin write functions (each checks the role and writes the audit log)
-- ---------------------------------------------------------------------

/** Suspend / reactivate (admin+). The server also bans/unbans the login via the auth admin API. */
create or replace function public.admin_set_account_status(p_user uuid, p_status text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_role text := public.admin_role(p_user);
begin
  perform public.require_admin('admin');
  if p_status not in ('active', 'suspended') then raise exception 'invalid_status' using errcode = '22023'; end if;
  if p_user = auth.uid() then raise exception 'cannot_change_self' using errcode = 'P0001'; end if;
  if target_role is not null and public.role_rank(target_role) >= public.role_rank(public.admin_role(auth.uid())) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  update public.profiles
     set account_status = p_status,
         suspended_at = case when p_status = 'suspended' then now() else null end,
         suspended_reason = case when p_status = 'suspended' then left(p_reason, 300) else null end
   where id = p_user;
  if not found then raise exception 'user_not_found' using errcode = 'P0002'; end if;
  perform public.write_audit(case when p_status = 'suspended' then 'user.suspend' else 'user.reactivate' end, 'user', p_user::text, jsonb_build_object('reason', p_reason));
end;
$$;

/** Grant / change / remove an admin role (super admins only). */
create or replace function public.admin_set_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_role text := public.admin_role(p_user);
begin
  perform public.require_admin('super_admin');
  if p_role is not null and p_role not in ('support', 'admin', 'super_admin') then raise exception 'invalid_role' using errcode = '22023'; end if;
  if p_user = auth.uid() then raise exception 'cannot_change_self' using errcode = 'P0001'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'user_not_found' using errcode = 'P0002'; end if;
  if old_role = 'super_admin' and coalesce(p_role, '') <> 'super_admin'
     and (select count(*) from public.user_roles where role = 'super_admin') <= 1 then
    raise exception 'last_super_admin' using errcode = 'P0001';
  end if;
  if p_role is null then
    delete from public.user_roles where user_id = p_user;
  else
    insert into public.user_roles (user_id, role, granted_by) values (p_user, p_role, auth.uid())
    on conflict (user_id) do update set role = excluded.role, granted_by = excluded.granted_by;
  end if;
  perform public.write_audit('user.role', 'user', p_user::text, jsonb_build_object('from', old_role, 'to', p_role));
end;
$$;

/** Change a user's subscription by hand (admin+), e.g. a complimentary upgrade or fixing a status. */
create or replace function public.admin_update_subscription(p_user uuid, p_plan text, p_status text, p_interval text default 'monthly', p_period_end timestamptz default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  before jsonb;
begin
  perform public.require_admin('admin');
  if not exists (select 1 from public.plans where id = p_plan) then raise exception 'plan_not_found' using errcode = 'P0002'; end if;
  if p_status not in ('active', 'trialing', 'past_due', 'canceled') then raise exception 'invalid_status' using errcode = '22023'; end if;
  if p_interval not in ('monthly', 'yearly') then raise exception 'invalid_interval' using errcode = '22023'; end if;
  select to_jsonb(s) into before from public.subscriptions s where s.user_id = p_user;
  if before is null then raise exception 'user_not_found' using errcode = 'P0002'; end if;
  update public.subscriptions
     set plan = p_plan, status = p_status, billing_interval = p_interval, current_period_end = p_period_end,
         canceled_at = case when p_status = 'canceled' then coalesce(canceled_at, now()) else null end
   where user_id = p_user;
  perform public.write_audit('subscription.update', 'user', p_user::text,
    jsonb_build_object('from', jsonb_build_object('plan', before ->> 'plan', 'status', before ->> 'status', 'billing_interval', before ->> 'billing_interval'),
                       'to', jsonb_build_object('plan', p_plan, 'status', p_status, 'billing_interval', p_interval)));
end;
$$;

/** Create or edit a plan (super admins). Pricing changes are recorded in the audit log. */
create or replace function public.admin_upsert_plan(p_plan jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  plan_id text := lower(btrim(p_plan ->> 'id'));
  before jsonb;
  after jsonb;
begin
  perform public.require_admin('super_admin');
  select to_jsonb(p) into before from public.plans p where p.id = plan_id;
  insert into public.plans as t (id, name, tagline, tier, price_monthly, price_yearly, currency, features, resume_limit, pdf_monthly_limit, ai_daily_limit, is_public, is_active, highlighted, badge, sort_order)
  values (
    plan_id, p_plan ->> 'name', coalesce(p_plan ->> 'tagline', ''), p_plan ->> 'tier',
    coalesce((p_plan ->> 'price_monthly')::numeric, 0), coalesce((p_plan ->> 'price_yearly')::numeric, 0),
    coalesce(nullif(p_plan ->> 'currency', ''), 'USD'), coalesce(p_plan -> 'features', '[]'::jsonb),
    (p_plan ->> 'resume_limit')::integer, (p_plan ->> 'pdf_monthly_limit')::integer, coalesce((p_plan ->> 'ai_daily_limit')::integer, 0),
    coalesce((p_plan ->> 'is_public')::boolean, true), coalesce((p_plan ->> 'is_active')::boolean, true),
    coalesce((p_plan ->> 'highlighted')::boolean, false), coalesce(p_plan ->> 'badge', ''), coalesce((p_plan ->> 'sort_order')::integer, 0))
  on conflict (id) do update set
    name = excluded.name, tagline = excluded.tagline, tier = excluded.tier,
    price_monthly = excluded.price_monthly, price_yearly = excluded.price_yearly, currency = excluded.currency,
    features = excluded.features, resume_limit = excluded.resume_limit, pdf_monthly_limit = excluded.pdf_monthly_limit,
    ai_daily_limit = excluded.ai_daily_limit, is_public = excluded.is_public, is_active = excluded.is_active,
    highlighted = excluded.highlighted, badge = excluded.badge, sort_order = excluded.sort_order;
  select to_jsonb(p) into after from public.plans p where p.id = plan_id;
  perform public.write_audit(case when before is null then 'plan.create' else 'plan.update' end, 'plan', plan_id,
    jsonb_build_object('before', before - 'created_at' - 'updated_at', 'after', after - 'created_at' - 'updated_at'));
  return plan_id;
end;
$$;

/** Edit a CV template's catalog entry (admin+). */
create or replace function public.admin_upsert_template(p_template jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  t_slug text := lower(btrim(p_template ->> 'slug'));
  before jsonb;
begin
  perform public.require_admin('admin');
  if t_slug !~ '^[a-z0-9][a-z0-9-]{1,39}$' then raise exception 'invalid_slug' using errcode = '22023'; end if;
  select to_jsonb(t) into before from public.templates t where t.slug = t_slug;
  if before is null then
    -- New template: must reuse an existing layout (designs are code; this adds a new styled version of one).
    if not exists (select 1 from public.templates where layout_component = p_template ->> 'layout_component') then
      raise exception 'unknown_layout' using errcode = '22023';
    end if;
    insert into public.templates (slug, name, category, description, layout_component, layout_type, style, color_options, font_options, preview_config, is_premium, is_active, sort_order)
    select t_slug, p_template ->> 'name', p_template ->> 'category', coalesce(p_template ->> 'description', ''),
           base.layout_component, base.layout_type, base.style,
           coalesce(p_template -> 'color_options', base.color_options), base.font_options,
           base.preview_config || jsonb_build_object('default_font', coalesce(p_template ->> 'default_font', base.preview_config ->> 'default_font'), 'added_at', to_char(now(), 'YYYY-MM-DD'), 'base', base.slug),
           coalesce((p_template ->> 'is_premium')::boolean, false), coalesce((p_template ->> 'is_active')::boolean, true),
           coalesce((p_template ->> 'sort_order')::integer, 100)
      from public.templates base where base.layout_component = p_template ->> 'layout_component'
      order by base.sort_order limit 1;
  else
    update public.templates set
      name = coalesce(p_template ->> 'name', name),
      category = coalesce(p_template ->> 'category', category),
      description = coalesce(p_template ->> 'description', description),
      color_options = coalesce(p_template -> 'color_options', color_options),
      preview_config = case when p_template ? 'default_font' then preview_config || jsonb_build_object('default_font', p_template ->> 'default_font') else preview_config end,
      is_premium = coalesce((p_template ->> 'is_premium')::boolean, is_premium),
      is_active = coalesce((p_template ->> 'is_active')::boolean, is_active),
      sort_order = coalesce((p_template ->> 'sort_order')::integer, sort_order)
    where slug = t_slug;
  end if;
  perform public.write_audit(case when before is null then 'template.create' else 'template.update' end, 'template', t_slug,
    jsonb_build_object('changes', p_template));
  return t_slug;
end;
$$;

/** Add / rename / reorder / hide a template category (admin+). */
create or replace function public.admin_upsert_category(p_name text, p_new_name text default null, p_sort integer default null, p_active boolean default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin('admin');
  if exists (select 1 from public.template_categories where name = p_name) then
    update public.template_categories set
      name = coalesce(nullif(btrim(p_new_name), ''), name),
      sort_order = coalesce(p_sort, sort_order),
      is_active = coalesce(p_active, is_active)
    where name = p_name;
    perform public.write_audit('category.update', 'category', p_name, jsonb_build_object('name', p_new_name, 'sort', p_sort, 'active', p_active));
  else
    insert into public.template_categories (name, sort_order, is_active) values (btrim(p_name), coalesce(p_sort, 100), coalesce(p_active, true));
    perform public.write_audit('category.create', 'category', p_name, '{}'::jsonb);
  end if;
end;
$$;

/** Delete an empty category (admin+). */
create or replace function public.admin_delete_category(p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin('admin');
  if exists (select 1 from public.templates where category = p_name) then raise exception 'category_in_use' using errcode = 'P0001'; end if;
  delete from public.template_categories where name = p_name;
  perform public.write_audit('category.delete', 'category', p_name, '{}'::jsonb);
end;
$$;

/** Create / edit a cover letter template (admin+). */
create or replace function public.admin_upsert_cover_letter_template(p_template jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  t_id uuid := nullif(p_template ->> 'id', '')::uuid;
begin
  perform public.require_admin('admin');
  if t_id is null then
    insert into public.cover_letter_templates (name, description, body, is_active, sort_order)
    values (p_template ->> 'name', coalesce(p_template ->> 'description', ''), p_template ->> 'body',
            coalesce((p_template ->> 'is_active')::boolean, true), coalesce((p_template ->> 'sort_order')::integer, 100))
    returning id into t_id;
    perform public.write_audit('cover_template.create', 'cover_letter_template', t_id::text, jsonb_build_object('name', p_template ->> 'name'));
  else
    update public.cover_letter_templates set
      name = coalesce(p_template ->> 'name', name), description = coalesce(p_template ->> 'description', description),
      body = coalesce(p_template ->> 'body', body), is_active = coalesce((p_template ->> 'is_active')::boolean, is_active),
      sort_order = coalesce((p_template ->> 'sort_order')::integer, sort_order)
    where id = t_id;
    if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
    perform public.write_audit('cover_template.update', 'cover_letter_template', t_id::text, jsonb_build_object('name', p_template ->> 'name', 'is_active', p_template ->> 'is_active'));
  end if;
  return t_id;
end;
$$;

/** Platform settings (super admins). Records exactly what changed. */
create or replace function public.admin_update_settings(p_settings jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  before jsonb;
  after jsonb;
begin
  perform public.require_admin('super_admin');
  select to_jsonb(s) into before from public.platform_settings s where id = 1;
  update public.platform_settings set
    app_name = coalesce(p_settings ->> 'app_name', app_name),
    short_name = coalesce(p_settings ->> 'short_name', short_name),
    tagline = coalesce(p_settings ->> 'tagline', tagline),
    support_email = coalesce(p_settings ->> 'support_email', support_email),
    logo_url = case when p_settings ? 'logo_url' then nullif(p_settings ->> 'logo_url', '') else logo_url end,
    maintenance_mode = coalesce((p_settings ->> 'maintenance_mode')::boolean, maintenance_mode),
    maintenance_message = coalesce(p_settings ->> 'maintenance_message', maintenance_message),
    announcement_active = coalesce((p_settings ->> 'announcement_active')::boolean, announcement_active),
    announcement_text = coalesce(p_settings ->> 'announcement_text', announcement_text),
    announcement_tone = coalesce(p_settings ->> 'announcement_tone', announcement_tone),
    announcement_link = coalesce(p_settings ->> 'announcement_link', announcement_link),
    ai_enabled = coalesce((p_settings ->> 'ai_enabled')::boolean, ai_enabled),
    ai_model_override = coalesce(p_settings ->> 'ai_model_override', ai_model_override),
    ai_input_cost_per_million = coalesce((p_settings ->> 'ai_input_cost_per_million')::numeric, ai_input_cost_per_million),
    ai_output_cost_per_million = coalesce((p_settings ->> 'ai_output_cost_per_million')::numeric, ai_output_cost_per_million),
    ai_alert_daily_requests = coalesce((p_settings ->> 'ai_alert_daily_requests')::integer, ai_alert_daily_requests),
    updated_at = now(), updated_by = auth.uid()
  where id = 1;
  select to_jsonb(s) into after from public.platform_settings s where id = 1;
  perform public.write_audit('settings.update', 'settings', 'platform', jsonb_build_object(
    'changed', (select coalesce(jsonb_object_agg(key, jsonb_build_object('from', before -> key, 'to', value)), '{}'::jsonb)
                  from jsonb_each(after) where key not in ('updated_at', 'updated_by') and before -> key is distinct from value)));
end;
$$;

-- Execute grants: authenticated may call; each function checks the role itself.
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'admin_overview()', 'admin_timeseries(text, integer)',
    'admin_list_users(text, text, text, text, integer, integer)', 'admin_user_detail(uuid)',
    'admin_ai_report(integer)', 'admin_plan_report()',
    'admin_list_subscriptions(text, text, integer, integer)', 'admin_list_payments(text, integer, integer)',
    'admin_set_account_status(uuid, text, text)', 'admin_set_role(uuid, text)',
    'admin_update_subscription(uuid, text, text, text, timestamptz)', 'admin_upsert_plan(jsonb)',
    'admin_upsert_template(jsonb)', 'admin_upsert_category(text, text, integer, boolean)', 'admin_delete_category(text)',
    'admin_upsert_cover_letter_template(jsonb)', 'admin_update_settings(jsonb)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', fn);
    execute format('grant execute on function public.%s to authenticated', fn);
  end loop;
end;
$$;
revoke all on function public.plan_tier(text) from public, anon, authenticated;
grant execute on function public.plan_tier(text) to authenticated;
