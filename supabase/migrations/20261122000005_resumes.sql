-- =====================================================================
-- ResumeNest — Phase 5: CVs saved to the account
--
--  public.resumes            one row per CV (design + content as JSON)
--  resume-photos bucket      CV photos, one folder per user: <user id>/<resume id>/<file>
--
-- Security:
--  * RLS: a user can only read / create / change / delete their own CVs.
--  * Column grants: id, user_id, version and timestamps can't be set by the client.
--  * version goes up by 1 on every change, so the app can detect edits made
--    in another tab or device (no silent overwrites).
--  * The number of CVs per plan is enforced here (Free: 3; paid plans: unlimited).
--    Keep in sync with planResumeLimits in src/config/pricing.ts.
-- =====================================================================

create or replace function public.resume_limit(plan text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when plan in ('premium', 'pro') then null else 3 end
$$;

create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default 'Untitled CV' check (char_length(btrim(title)) between 1 and 80),
  template_slug text not null references public.templates (slug),
  design jsonb not null check (jsonb_typeof(design) = 'object' and pg_column_size(design) <= 4096),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 262144),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index resumes_user_updated_idx on public.resumes (user_id, updated_at desc);

-- Plan limit (runs with owner rights so it can read the subscription; locks per user to stop races).
create or replace function public.enforce_resume_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_plan text;
  max_resumes integer;
  existing integer;
begin
  perform pg_advisory_xact_lock(hashtext('resumes:' || new.user_id::text));
  select case when s.status in ('active', 'trialing') then s.plan else 'free' end
    into current_plan
    from public.subscriptions s
   where s.user_id = new.user_id;
  max_resumes := public.resume_limit(coalesce(current_plan, 'free'));
  if max_resumes is not null then
    select count(*) into existing from public.resumes where user_id = new.user_id;
    if existing >= max_resumes then
      raise exception 'resume_limit' using errcode = 'P0001', hint = max_resumes::text;
    end if;
  end if;
  return new;
end;
$$;

create trigger resumes_enforce_limit
  before insert on public.resumes
  for each row execute function public.enforce_resume_limit();

-- Every real change bumps the version and the timestamp.
create or replace function public.bump_resume_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.title, new.template_slug, new.design, new.data) is distinct from (old.title, old.template_slug, old.design, old.data) then
    new.version := old.version + 1;
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger resumes_bump_version
  before update on public.resumes
  for each row execute function public.bump_resume_version();

-- Grants: the client may only write the CV's own content.
revoke all on public.resumes from anon, authenticated;
grant select, delete on public.resumes to authenticated;
grant insert (title, template_slug, design, data) on public.resumes to authenticated;
grant update (title, template_slug, design, data) on public.resumes to authenticated;

alter table public.resumes enable row level security;

create policy "Users can read their own CVs"
  on public.resumes for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can create their own CVs"
  on public.resumes for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their own CVs"
  on public.resumes for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own CVs"
  on public.resumes for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- CV photos. Public-read so the CV can show them (file names are random),
-- but only the owner can add, replace or remove files in their folder.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resume-photos', 'resume-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "CV photos are publicly readable"
  on storage.objects for select
  using (bucket_id = 'resume-photos');

create policy "Users can upload their own CV photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'resume-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users can update their own CV photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'resume-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'resume-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users can delete their own CV photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'resume-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
