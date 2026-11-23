-- =====================================================================
-- ResumeNest — Phase 4: template library
--
--   templates                  public catalog (read-only for everyone;
--                              rows come from the generated seed migration)
--   user_template_selections   each user's chosen template + style choices
--                              (the start of the CV workflow used in Phase 5)
--   template_popularity()      anonymous counts for "Sort by popular"
--
-- Premium access is enforced IN THE DATABASE: a free account cannot save a
-- premium template, even by calling the API directly.
-- =====================================================================

create table public.templates (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9-]{1,40}$'),
  name              text not null check (char_length(name) between 1 and 60),
  category          text not null check (category in (
                      'Professional', 'Modern', 'Minimal', 'Executive', 'Creative', 'Corporate',
                      'Student & Graduate', 'Experienced Professional', 'Technology & IT', 'Academic')),
  description       text not null default '' check (char_length(description) <= 300),
  -- Optional static image. Previews are normally rendered live from the layout component.
  thumbnail         text check (thumbnail is null or char_length(thumbnail) <= 2048),
  layout_component  text not null check (layout_component ~ '^[a-z0-9-]{1,40}$'),
  layout_type       text not null check (layout_type in ('one-column', 'two-column')),
  style             text not null default 'modern' check (style in ('modern', 'traditional')),
  color_options     jsonb not null default '[]'::jsonb check (jsonb_typeof(color_options) = 'array'),
  font_options      jsonb not null default '[]'::jsonb check (jsonb_typeof(font_options) = 'array'),
  preview_config    jsonb not null default '{}'::jsonb check (jsonb_typeof(preview_config) = 'object'),
  is_premium        boolean not null default false,
  is_active         boolean not null default true,
  sort_order        integer not null default 100,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index templates_category_idx on public.templates (category) where is_active;

create trigger templates_set_updated_at
  before update on public.templates
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- The user's current template choice (one per user)
-- ---------------------------------------------------------------------
create table public.user_template_selections (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  template_slug  text not null references public.templates (slug) on update cascade,
  accent         text check (accent is null or accent ~ '^#[0-9a-fA-F]{6}$'),
  font_pairing   text check (font_pairing is null or font_pairing in
                   ('modern', 'elegant', 'clean', 'bold', 'tech', 'classic', 'editorial')),
  text_scale     numeric(3, 2) not null default 1.00 check (text_scale between 0.85 and 1.15),
  show_photo     boolean not null default true,
  selected_at    timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index user_template_selections_template_idx on public.user_template_selections (template_slug);

create trigger user_template_selections_set_updated_at
  before update on public.user_template_selections
  for each row execute function public.set_updated_at();

-- Access rules: template must exist and be active; premium needs an active paid plan.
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
  select is_premium, is_active into template_premium, template_active
  from public.templates where slug = new.template_slug;

  if template_active is distinct from true then
    raise exception 'template_unavailable' using errcode = 'P0001';
  end if;

  if template_premium and not exists (
    select 1 from public.subscriptions s
    where s.user_id = new.user_id
      and s.plan in ('premium', 'pro')
      and s.status in ('active', 'trialing')
  ) then
    raise exception 'premium_required' using errcode = 'P0001';
  end if;

  if tg_op = 'INSERT' or new.template_slug is distinct from old.template_slug then
    new.selected_at = now();
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_template_access() from public, anon, authenticated;

create trigger user_template_selections_enforce_access
  before insert or update on public.user_template_selections
  for each row execute function public.enforce_template_access();

-- ---------------------------------------------------------------------
-- Popularity: aggregate counts only, never who chose what
-- ---------------------------------------------------------------------
create or replace function public.template_popularity()
returns table (template_slug text, score bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select t.slug,
         (select count(*) from public.user_template_selections s where s.template_slug = t.slug)
       + (select count(*) from public.saved_templates st where st.template_slug = t.slug)
  from public.templates t
  where t.is_active;
$$;

revoke execute on function public.template_popularity() from public;
grant execute on function public.template_popularity() to anon, authenticated;

-- ---------------------------------------------------------------------
-- New activity type
-- ---------------------------------------------------------------------
alter table public.user_activity drop constraint user_activity_activity_type_check;
alter table public.user_activity add constraint user_activity_activity_type_check check (activity_type in (
  'account_created', 'signed_in', 'email_verified', 'profile_updated', 'avatar_updated',
  'email_change_requested', 'password_changed', 'preferences_updated',
  'onboarding_completed', 'template_saved', 'template_removed', 'template_selected', 'data_exported',
  'resume_created', 'resume_updated', 'resume_deleted'));

-- ---------------------------------------------------------------------
-- Privileges + Row Level Security
-- ---------------------------------------------------------------------
revoke all on public.templates, public.user_template_selections from anon, authenticated;

grant select on public.templates to anon, authenticated;

grant select, delete on public.user_template_selections to authenticated;
grant insert (user_id, template_slug, accent, font_pairing, text_scale, show_photo)
  on public.user_template_selections to authenticated;
grant update (template_slug, accent, font_pairing, text_scale, show_photo)
  on public.user_template_selections to authenticated;

alter table public.templates enable row level security;
alter table public.user_template_selections enable row level security;

create policy "Anyone can view active templates"
  on public.templates for select to anon, authenticated
  using (is_active);

create policy "Users can view their template selection"
  on public.user_template_selections for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their template selection"
  on public.user_template_selections for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can change their template selection"
  on public.user_template_selections for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can clear their template selection"
  on public.user_template_selections for delete to authenticated
  using ((select auth.uid()) = user_id);
