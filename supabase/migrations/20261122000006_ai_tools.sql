-- =====================================================================
-- ResumeNest — Phase 6: AI tools
--
--  * Monthly AI credits per plan (Free 10, Premium 200, Pro 600), reset at the start of each month.
--    Keep in sync with planAiCredits in src/config/pricing.ts.
--  * public.ai_usage: one row per AI request. Credits are RESERVED before calling the AI provider,
--    then COMPLETED (kept) or RELEASED (refunded) — all inside the database, so parallel requests
--    can never spend more credits than the user has.
--  * public.cover_letters: cover letters saved to the account (owner-only).
-- =====================================================================

alter table public.subscriptions add column ai_credits_reset_at timestamptz not null default date_trunc('month', now());

create or replace function public.ai_credit_allowance(plan text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case plan when 'pro' then 600 when 'premium' then 200 else 10 end
$$;

create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  feature text not null check (feature in ('summary', 'experience', 'skills', 'improve', 'cover_letter', 'ats_review', 'resume_draft')),
  credits integer not null check (credits between 1 and 5),
  status text not null default 'pending' check (status in ('pending', 'completed', 'refunded')),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index ai_usage_user_created_idx on public.ai_usage (user_id, created_at desc);

-- Users can read their own usage history; all writes go through the functions below.
revoke all on public.ai_usage from anon, authenticated;
grant select on public.ai_usage to authenticated;
alter table public.ai_usage enable row level security;
create policy "Users can read their own AI usage" on public.ai_usage for select to authenticated using (user_id = (select auth.uid()));

/** Reserve credits for one AI request. Returns the usage id. Raises 'ai_credits_exhausted' when not enough. */
create or replace function public.reserve_ai_credits(p_feature text, p_credits integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  sub public.subscriptions%rowtype;
  effective_plan text;
  usage_id uuid;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if p_credits is null or p_credits < 1 or p_credits > 5 then raise exception 'invalid_credits' using errcode = '22023'; end if;

  select * into sub from public.subscriptions where user_id = uid for update;
  if not found then raise exception 'no_subscription' using errcode = 'P0001'; end if;
  effective_plan := case when sub.status in ('active', 'trialing') then sub.plan else 'free' end;

  -- New month → refill to the plan's allowance.
  if sub.ai_credits_reset_at < date_trunc('month', now()) then
    update public.subscriptions
       set ai_credits = public.ai_credit_allowance(effective_plan), ai_credits_reset_at = date_trunc('month', now())
     where user_id = uid
     returning * into sub;
  end if;

  if sub.ai_credits < p_credits then
    raise exception 'ai_credits_exhausted' using errcode = 'P0001', hint = sub.ai_credits::text;
  end if;

  update public.subscriptions set ai_credits = ai_credits - p_credits where user_id = uid;
  insert into public.ai_usage (user_id, feature, credits) values (uid, p_feature, p_credits) returning id into usage_id;
  return usage_id;
end;
$$;

/** Mark a reserved request as done (credits stay spent). Returns false if it wasn't pending (e.g. released). */
create or replace function public.complete_ai_usage(p_usage uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.ai_usage set status = 'completed', finished_at = now()
   where id = p_usage and user_id = auth.uid() and status = 'pending';
  return found;
end;
$$;

/** Give the credits back when the AI request failed. Only for the user's own pending request from the last 10 minutes. */
create or replace function public.release_ai_usage(p_usage uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  spent integer;
begin
  update public.ai_usage set status = 'refunded', finished_at = now()
   where id = p_usage and user_id = auth.uid() and status = 'pending' and created_at > now() - interval '10 minutes'
   returning credits into spent;
  if spent is null then return false; end if;
  update public.subscriptions set ai_credits = ai_credits + spent where user_id = auth.uid();
  return true;
end;
$$;

revoke all on function public.reserve_ai_credits(text, integer) from public, anon;
revoke all on function public.complete_ai_usage(uuid) from public, anon;
revoke all on function public.release_ai_usage(uuid) from public, anon;
grant execute on function public.reserve_ai_credits(text, integer) to authenticated;
grant execute on function public.complete_ai_usage(uuid) to authenticated;
grant execute on function public.release_ai_usage(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Cover letters
-- ---------------------------------------------------------------------
create table public.cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  resume_id uuid references public.resumes (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  company text not null default '' check (char_length(company) <= 120),
  job_title text not null default '' check (char_length(job_title) <= 120),
  body text not null check (char_length(body) between 1 and 8000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cover_letters_user_idx on public.cover_letters (user_id, updated_at desc);

create trigger cover_letters_set_updated_at
  before update on public.cover_letters
  for each row execute function public.set_updated_at();

-- A cover letter may only point at one of the user's own CVs.
create or replace function public.check_cover_letter_resume()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.resume_id is not null and not exists (select 1 from public.resumes r where r.id = new.resume_id and r.user_id = new.user_id) then
    raise exception 'resume_not_found' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger cover_letters_check_resume
  before insert or update on public.cover_letters
  for each row execute function public.check_cover_letter_resume();

revoke all on public.cover_letters from anon, authenticated;
grant select, delete on public.cover_letters to authenticated;
grant insert (resume_id, title, company, job_title, body) on public.cover_letters to authenticated;
grant update (resume_id, title, company, job_title, body) on public.cover_letters to authenticated;
alter table public.cover_letters enable row level security;
create policy "Users can read their own cover letters" on public.cover_letters for select to authenticated using (user_id = (select auth.uid()));
create policy "Users can create their own cover letters" on public.cover_letters for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users can update their own cover letters" on public.cover_letters for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users can delete their own cover letters" on public.cover_letters for delete to authenticated using (user_id = (select auth.uid()));
