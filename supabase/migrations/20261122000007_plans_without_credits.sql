-- =====================================================================
-- ResumeNest — Plans without credits
--
-- Earning model: Free $0 · Premium · Pro. Access depends only on the plan.
--   Free     : 1 CV, 3 PDF downloads per month, no AI
--   Premium  : unlimited CVs and downloads, AI writing in the editor
--   Pro      : everything + AI Resume Generator, AI cover letters, AI ATS review
-- A hidden fair-use limit per 24 hours protects the AI bill (Premium 60, Pro 200).
-- Keep in sync with src/config/pricing.ts.
-- =====================================================================

-- ---------- remove AI credits ----------
drop function if exists public.reserve_ai_credits(text, integer);
drop function if exists public.ai_credit_allowance(text);
alter table public.subscriptions drop column if exists ai_credits;
alter table public.subscriptions drop column if exists ai_credits_reset_at;
alter table public.ai_usage drop column if exists credits;

-- ---------- helpers ----------
create or replace function public.effective_plan(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select case when s.status in ('active', 'trialing') then s.plan else 'free' end from public.subscriptions s where s.user_id = p_user),
    'free')
$$;
revoke all on function public.effective_plan(uuid) from public, anon, authenticated;

create or replace function public.resume_limit(plan text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when plan in ('premium', 'pro') then null else 1 end
$$;

create or replace function public.pdf_download_limit(plan text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when plan in ('premium', 'pro') then null else 3 end
$$;

create or replace function public.ai_feature_plan(feature text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when feature in ('summary', 'experience', 'skills', 'improve') then 'premium'
    when feature in ('cover_letter', 'ats_review', 'resume_draft') then 'pro'
  end
$$;

create or replace function public.ai_daily_limit(plan text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case plan when 'pro' then 200 when 'premium' then 60 else 0 end
$$;

-- ---------- AI requests ----------
/**
 * Start one AI request. Checks the plan allows the tool and the fair-use limit.
 * Raises 'ai_plan_required' (hint = plan needed) or 'ai_daily_limit'. Returns the usage id.
 */
create or replace function public.start_ai_request(p_feature text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  plan text;
  needed text := public.ai_feature_plan(p_feature);
  used integer;
  usage_id uuid;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if needed is null then raise exception 'unknown_feature' using errcode = '22023'; end if;
  plan := public.effective_plan(uid);
  if not (plan = 'pro' or (needed = 'premium' and plan = 'premium')) then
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

/** A failed request doesn't count towards the fair-use limit. */
create or replace function public.release_ai_usage(p_usage uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.ai_usage set status = 'refunded', finished_at = now()
   where id = p_usage and user_id = auth.uid() and status = 'pending' and created_at > now() - interval '10 minutes';
  return found;
end;
$$;

revoke all on function public.start_ai_request(text) from public, anon;
grant execute on function public.start_ai_request(text) to authenticated;
revoke all on function public.release_ai_usage(uuid) from public, anon;
grant execute on function public.release_ai_usage(uuid) to authenticated;

-- ---------- PDF downloads ----------
create table public.pdf_downloads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  resume_id uuid references public.resumes (id) on delete set null,
  created_at timestamptz not null default now()
);
create index pdf_downloads_user_idx on public.pdf_downloads (user_id, created_at desc);
revoke all on public.pdf_downloads from anon, authenticated;
grant select on public.pdf_downloads to authenticated;
alter table public.pdf_downloads enable row level security;
create policy "Users can read their own downloads" on public.pdf_downloads for select to authenticated using (user_id = (select auth.uid()));

/**
 * Record one PDF download. Free plan: 3 per calendar month (raises 'download_limit').
 * Returns downloads left this month, or null for unlimited plans.
 */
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
  return case when max_downloads is null then null else max_downloads - used - 1 end;
end;
$$;
revoke all on function public.record_pdf_download(uuid) from public, anon;
grant execute on function public.record_pdf_download(uuid) to authenticated;

/** Downloads left this month for the signed-in user (null = unlimited). */
create or replace function public.pdf_downloads_left()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.pdf_download_limit(public.effective_plan(auth.uid())) is null then null
    else greatest(0, public.pdf_download_limit(public.effective_plan(auth.uid()))
      - (select count(*)::integer from public.pdf_downloads where user_id = auth.uid() and created_at >= date_trunc('month', now())))
  end
$$;
revoke all on function public.pdf_downloads_left() from public, anon;
grant execute on function public.pdf_downloads_left() to authenticated;
