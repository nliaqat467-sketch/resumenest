-- =====================================================================
-- ResumeNest — Phase 3: profiles, preferences, activity,
-- onboarding, subscriptions and saved templates.
--
-- Security model
--   * Every table has Row Level Security enabled.
--   * Users can only read (and where allowed, change) rows where
--     user_id / id = auth.uid().
--   * Column-level grants stop users from editing protected columns
--     (e.g. profile email, subscription plan, AI credits).
--   * Rows are created by a SECURITY DEFINER trigger when a user signs
--     up, and removed by ON DELETE CASCADE when the auth user is deleted.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- profiles (1 row per user, id = auth.users.id)
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  email       text not null check (char_length(email) between 3 and 320),
  avatar_url  text check (avatar_url is null or char_length(avatar_url) <= 2048),
  country     text check (country is null or char_length(country) <= 80),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index profiles_email_idx on public.profiles (lower(email));

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- user_preferences
-- ---------------------------------------------------------------------
create table public.user_preferences (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null unique references auth.users (id) on delete cascade,
  preferred_language  text not null default 'en'
                      check (preferred_language in ('en', 'ur', 'ar', 'hi', 'es', 'fr', 'de')),
  preferred_theme     text not null default 'system'
                      check (preferred_theme in ('light', 'dark', 'system')),
  preferred_currency  text not null default 'USD'
                      check (preferred_currency ~ '^[A-Z]{3}$'),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- user_activity (append-only log, newest first)
-- ---------------------------------------------------------------------
create table public.user_activity (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  activity_type  text not null check (activity_type in (
                   'account_created', 'signed_in', 'email_verified', 'profile_updated', 'avatar_updated',
                   'email_change_requested', 'password_changed', 'preferences_updated',
                   'onboarding_completed', 'template_saved', 'template_removed', 'data_exported',
                   'resume_created', 'resume_updated', 'resume_deleted')),
  description    text not null default '' check (char_length(description) <= 500),
  created_at     timestamptz not null default now()
);

create index user_activity_user_created_idx on public.user_activity (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- user_onboarding
-- ---------------------------------------------------------------------
create table public.user_onboarding (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null unique references auth.users (id) on delete cascade,
  completed           boolean not null default false,
  career_level        text check (career_level is null or career_level in
                        ('student', 'fresh_graduate', 'experienced', 'freelancer', 'career_changer')),
  target_job_title    text check (target_job_title is null or char_length(target_job_title) <= 120),
  preferred_cv_style  text check (preferred_cv_style is null or preferred_cv_style in
                        ('modern', 'minimalist', 'creative', 'corporate', 'executive')),
  completed_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create trigger user_onboarding_set_updated_at
  before update on public.user_onboarding
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- subscriptions (read-only for users; changed later by the payment webhook
-- using the service role)
-- ---------------------------------------------------------------------
create table public.subscriptions (
  id                        uuid primary key default gen_random_uuid(),
  user_id                   uuid not null unique references auth.users (id) on delete cascade,
  plan                      text not null default 'free' check (plan in ('free', 'premium', 'pro')),
  status                    text not null default 'active'
                            check (status in ('active', 'trialing', 'past_due', 'canceled')),
  ai_credits                integer not null default 10 check (ai_credits >= 0),
  current_period_end        timestamptz,
  provider_customer_id      text,
  provider_subscription_id  text,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- saved_templates (user's favourite resume templates)
-- ---------------------------------------------------------------------
create table public.saved_templates (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  template_slug  text not null check (template_slug ~ '^[a-z0-9-]{1,40}$'),
  created_at     timestamptz not null default now(),
  unique (user_id, template_slug)
);

create index saved_templates_user_idx on public.saved_templates (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- New user setup: runs inside the sign-up transaction
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, email, full_name, avatar_url, country)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(meta ->> 'full_name', meta ->> 'name', ''), 120),
    nullif(left(coalesce(meta ->> 'avatar_url', meta ->> 'picture', ''), 2048), ''),
    nullif(left(coalesce(meta ->> 'country', ''), 80), '')
  );

  insert into public.user_preferences (user_id) values (new.id);
  insert into public.user_onboarding (user_id) values (new.id);
  insert into public.subscriptions (user_id) values (new.id);
  insert into public.user_activity (user_id, activity_type, description)
  values (new.id, 'account_created', 'Your ResumeNest account was created.');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in sync after a confirmed email change.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = coalesce(new.email, '') where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- Trigger functions must not be callable directly through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_email_change() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Privileges: start from nothing, then grant only what each table needs.
-- ---------------------------------------------------------------------
revoke all on public.profiles, public.user_preferences, public.user_activity,
              public.user_onboarding, public.subscriptions, public.saved_templates
  from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, avatar_url, country) on public.profiles to authenticated;

grant select on public.user_preferences to authenticated;
grant update (preferred_language, preferred_theme, preferred_currency) on public.user_preferences to authenticated;

grant select on public.user_activity to authenticated;
grant insert (user_id, activity_type, description) on public.user_activity to authenticated;

grant select on public.user_onboarding to authenticated;
grant update (completed, career_level, target_job_title, preferred_cv_style, completed_at)
  on public.user_onboarding to authenticated;

grant select on public.subscriptions to authenticated;

grant select, delete on public.saved_templates to authenticated;
grant insert (user_id, template_slug) on public.saved_templates to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- (select auth.uid()) is wrapped in a sub-select so Postgres evaluates it once per query.
-- ---------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.user_preferences  enable row level security;
alter table public.user_activity     enable row level security;
alter table public.user_onboarding   enable row level security;
alter table public.subscriptions     enable row level security;
alter table public.saved_templates   enable row level security;

-- profiles
create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- user_preferences
create policy "Users can view their own preferences"
  on public.user_preferences for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can update their own preferences"
  on public.user_preferences for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- user_activity: read own; add own entries, but never forge system events
create policy "Users can view their own activity"
  on public.user_activity for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can log their own activity"
  on public.user_activity for insert to authenticated
  with check ((select auth.uid()) = user_id and activity_type <> 'account_created');

-- user_onboarding
create policy "Users can view their own onboarding"
  on public.user_onboarding for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can update their own onboarding"
  on public.user_onboarding for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- subscriptions: read-only
create policy "Users can view their own subscription"
  on public.subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);

-- saved_templates
create policy "Users can view their saved templates"
  on public.saved_templates for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can save templates"
  on public.saved_templates for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can remove their saved templates"
  on public.saved_templates for delete to authenticated
  using ((select auth.uid()) = user_id);
