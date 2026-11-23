\set QUIET on
\o /dev/null
create schema if not exists t;
create table t.results (name text, ok boolean);
grant usage on schema t to anon, authenticated, service_role;
grant insert, select on t.results to anon, authenticated, service_role;
create function t.check(name text, ok boolean) returns void language sql as $$ insert into t.results values (name, coalesce(ok,false)) $$;
grant execute on function t.check(text, boolean) to anon, authenticated, service_role;
-- run a statement as the current role; true if it raised an error
create function t.fails(sql text) returns boolean language plpgsql as $$
begin execute sql; return false; exception when others then return true; end $$;
create function t.rows(sql text) returns int language plpgsql as $$
declare n int; begin execute sql; get diagnostics n = row_count; return n; end $$;
grant execute on all functions in schema t to anon, authenticated, service_role;

-- two users sign up
insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111', 'ayesha@example.com', '{"full_name":"Ayesha Khan","country":"Pakistan"}'),
 ('22222222-2222-2222-2222-222222222222', 'bilal@example.com', '{"full_name":"Bilal Ahmed","country":"United Kingdom"}');

select t.check('signup trigger creates profile with name + country',
  (select full_name = 'Ayesha Khan' and country = 'Pakistan' and email = 'ayesha@example.com' from public.profiles where id = '11111111-1111-1111-1111-111111111111'));
select t.check('signup trigger creates preferences, onboarding, free subscription, activity',
  (select count(*) from public.user_preferences) = 2 and (select count(*) from public.user_onboarding where completed = false) = 2
  and (select count(*) from public.subscriptions where plan = 'free') = 2
  and (select count(*) from public.user_activity where activity_type = 'account_created') = 2);
insert into storage.objects (bucket_id, name, owner) values ('avatars', '22222222-2222-2222-2222-222222222222/me.png', '22222222-2222-2222-2222-222222222222');
insert into public.saved_templates (user_id, template_slug) values ('22222222-2222-2222-2222-222222222222', 'aurora');

-- ===== act as Ayesha =====
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

select t.check('A sees only her own profile', (select count(*) = 1 and bool_and(id = auth.uid()) from public.profiles));
select t.check('A cannot see B preferences', (select count(*) from public.user_preferences where user_id <> auth.uid()) = 0);
select t.check('A cannot see B activity', (select count(*) from public.user_activity where user_id <> auth.uid()) = 0);
select t.check('A cannot see B onboarding', (select count(*) from public.user_onboarding where user_id <> auth.uid()) = 0);
select t.check('A cannot see B subscription', (select count(*) from public.subscriptions where user_id <> auth.uid()) = 0);
select t.check('A cannot see B saved templates', (select count(*) from public.saved_templates) = 0);
select t.check('A cannot update B profile (0 rows)', t.rows($$update public.profiles set full_name = 'hacked' where id = '22222222-2222-2222-2222-222222222222'$$) = 0);
select t.check('A can update her own name', t.rows($$update public.profiles set full_name = 'Ayesha K.' where id = auth.uid()$$) = 1);
select t.check('A cannot change profile email column directly', t.fails($$update public.profiles set email = 'x@y.com' where id = auth.uid()$$));
select t.check('A cannot change profile id', t.fails($$update public.profiles set id = gen_random_uuid() where id = auth.uid()$$));
select t.check('A cannot upgrade her own plan', t.fails($$update public.subscriptions set plan = 'pro' where user_id = auth.uid()$$));
select t.check('A cannot upgrade her own plan', t.fails($$update public.subscriptions set plan = 'pro' where user_id = auth.uid()$$));
select t.check('A cannot insert a subscription', t.fails($$insert into public.subscriptions (user_id, plan) values (auth.uid(), 'pro')$$));
select t.check('A cannot insert a second profile', t.fails($$insert into public.profiles (id, email) values (gen_random_uuid(), 'z@z.com')$$));
select t.check('A cannot delete her profile directly', t.fails($$delete from public.profiles where id = auth.uid()$$));
select t.check('A can log her own activity', not t.fails($$insert into public.user_activity (user_id, activity_type, description) values (auth.uid(), 'profile_updated', 'Updated name')$$));
select t.check('A cannot log activity for B', t.fails($$insert into public.user_activity (user_id, activity_type) values ('22222222-2222-2222-2222-222222222222', 'profile_updated')$$));
select t.check('A cannot forge account_created', t.fails($$insert into public.user_activity (user_id, activity_type) values (auth.uid(), 'account_created')$$));
select t.check('A cannot use unknown activity types', t.fails($$insert into public.user_activity (user_id, activity_type) values (auth.uid(), 'became_admin')$$));
select t.check('A cannot edit or delete activity history', t.fails($$update public.user_activity set description = 'x'$$) and t.fails($$delete from public.user_activity$$));
select t.check('A can update preferences with valid values', t.rows($$update public.user_preferences set preferred_theme = 'dark', preferred_currency = 'PKR', preferred_language = 'ur' where user_id = auth.uid()$$) = 1);
select t.check('Invalid theme is rejected', t.fails($$update public.user_preferences set preferred_theme = 'neon' where user_id = auth.uid()$$));
select t.check('Invalid currency is rejected', t.fails($$update public.user_preferences set preferred_currency = 'rupees' where user_id = auth.uid()$$));
select t.check('A cannot update B preferences (0 rows)', t.rows($$update public.user_preferences set preferred_theme = 'dark' where user_id = '22222222-2222-2222-2222-222222222222'$$) = 0);
select t.check('A can complete onboarding', t.rows($$update public.user_onboarding set completed = true, career_level = 'student', target_job_title = 'Frontend Developer', preferred_cv_style = 'modern', completed_at = now() where user_id = auth.uid()$$) = 1);
select t.check('Invalid career level is rejected', t.fails($$update public.user_onboarding set career_level = 'ceo' where user_id = auth.uid()$$));
select t.check('A cannot move onboarding row to B', t.fails($$update public.user_onboarding set user_id = '22222222-2222-2222-2222-222222222222' where user_id = auth.uid()$$));
select t.check('A can save a template', not t.fails($$insert into public.saved_templates (user_id, template_slug) values (auth.uid(), 'noir')$$));
select t.check('Saving the same template twice is rejected', t.fails($$insert into public.saved_templates (user_id, template_slug) values (auth.uid(), 'noir')$$));
select t.check('Bad template slug is rejected', t.fails($$insert into public.saved_templates (user_id, template_slug) values (auth.uid(), '<script>')$$));
select t.check('A cannot save templates for B', t.fails($$insert into public.saved_templates (user_id, template_slug) values ('22222222-2222-2222-2222-222222222222', 'mono')$$));
select t.check('A cannot delete B saved templates (0 rows)', t.rows($$delete from public.saved_templates where user_id = '22222222-2222-2222-2222-222222222222'$$) = 0);
select t.check('A can upload avatar to her folder', not t.fails($$insert into storage.objects (bucket_id, name, owner) values ('avatars', '11111111-1111-1111-1111-111111111111/avatar.png', auth.uid())$$));
select t.check('A cannot upload into B folder', t.fails($$insert into storage.objects (bucket_id, name, owner) values ('avatars', '22222222-2222-2222-2222-222222222222/evil.png', auth.uid())$$));
select t.check('A cannot delete B avatar (0 rows)', t.rows($$delete from storage.objects where name like '22222222%'$$) = 0);
select t.check('A cannot call the signup trigger function', t.fails($$select public.handle_new_user()$$));
reset role;

-- ===== anonymous visitor =====
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.check('Anonymous users cannot read profiles', t.fails($$select * from public.profiles$$));
select t.check('Anonymous users cannot read subscriptions', t.fails($$select * from public.subscriptions$$));
select t.check('Anonymous users cannot write activity', t.fails($$insert into public.user_activity (user_id, activity_type) values ('11111111-1111-1111-1111-111111111111','signed_in')$$));
reset role;

-- ===== B still intact =====
select t.check('B profile was not changed by A', (select full_name from public.profiles where id = '22222222-2222-2222-2222-222222222222') = 'Bilal Ahmed');
select t.check('B avatar still exists', (select count(*) from storage.objects where name like '22222222%') = 1);

-- ===== service role (server-only, e.g. future payment webhook) =====
set role service_role;
select t.check('Service role can upgrade a plan (server-side only)', t.rows($$update public.subscriptions set plan = 'premium' where user_id = '22222222-2222-2222-2222-222222222222'$$) = 1);
reset role;

-- ===================== Phase 4: template library =====================
set role anon;
select t.check('P4: anyone can read the active template catalog (36)', (select count(*) from public.templates) = 36);
select t.check('P4: catalog has 14 free and 22 premium', (select count(*) filter (where not is_premium) = 14 and count(*) filter (where is_premium) = 22 from public.templates));
select t.check('P4: visitors cannot change the catalog', t.fails($$update public.templates set is_premium = false$$) and t.fails($$insert into public.templates (slug, name, category, layout_component, layout_type) values ('x','X','Modern','x','one-column')$$));
select t.check('P4: popularity is public but aggregate-only', (select count(*) from public.template_popularity()) = 36);
select t.check('P4: visitors cannot read anyone''s selection', t.fails($$select * from public.user_template_selections$$));
reset role;
update public.templates set is_active = false where slug = 'swiss';
set role anon;
select t.check('P4: inactive templates are hidden', (select count(*) from public.templates where slug = 'swiss') = 0);
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select t.check('P4: signed-in users cannot edit the catalog (0 rows or denied)', t.fails($$update public.templates set is_premium = false where slug = 'noir'$$));
select t.check('P4: free user can select a free template', not t.fails($$insert into public.user_template_selections (user_id, template_slug, accent, font_pairing, text_scale, show_photo) values (auth.uid(), 'aurora', '#6d28d9', 'modern', 1.0, true)$$));
select t.check('P4: free user cannot switch to a premium template', t.fails($$update public.user_template_selections set template_slug = 'noir' where user_id = auth.uid()$$));
select t.check('P4: selection still the free template afterwards', (select template_slug from public.user_template_selections where user_id = auth.uid()) = 'aurora');
select t.check('P4: unknown template is rejected', t.fails($$update public.user_template_selections set template_slug = 'does-not-exist' where user_id = auth.uid()$$));
select t.check('P4: inactive template is rejected', t.fails($$update public.user_template_selections set template_slug = 'swiss' where user_id = auth.uid()$$));
select t.check('P4: bad colour value is rejected', t.fails($$update public.user_template_selections set accent = 'red;drop' where user_id = auth.uid()$$));
select t.check('P4: out-of-range text size is rejected', t.fails($$update public.user_template_selections set text_scale = 3 where user_id = auth.uid()$$));
select t.check('P4: user can change style choices', t.rows($$update public.user_template_selections set accent = '#2563eb', text_scale = 1.1, font_pairing = 'elegant' where user_id = auth.uid()$$) = 1);
select t.check('P4: user cannot create a selection for someone else', t.fails($$insert into public.user_template_selections (user_id, template_slug) values ('22222222-2222-2222-2222-222222222222', 'aurora')$$));
select t.check('P4: template_selected activity is allowed', not t.fails($$insert into public.user_activity (user_id, activity_type, description) values (auth.uid(), 'template_selected', 'Selected Aurora')$$));
select t.check('P4: users cannot call the access trigger directly', t.fails($$select public.enforce_template_access()$$));
reset role;

-- B is upgraded by the server (future payment webhook) → premium works
update public.subscriptions set plan = 'pro', status = 'active' where user_id = '22222222-2222-2222-2222-222222222222';
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select t.check('P4: paid user can select a premium template', not t.fails($$insert into public.user_template_selections (user_id, template_slug) values (auth.uid(), 'noir')$$));
select t.check('P4: users see only their own selection', (select count(*) from public.user_template_selections) = 1 and (select template_slug from public.user_template_selections) = 'noir');
select t.check('P4: user cannot change another user''s selection (0 rows)', t.rows($$update public.user_template_selections set template_slug = 'mono' where user_id = '11111111-1111-1111-1111-111111111111'$$) = 0);
reset role;
update public.subscriptions set plan = 'free' where user_id = '22222222-2222-2222-2222-222222222222';
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select t.check('P4: after downgrade, editing a premium selection is blocked', t.fails($$update public.user_template_selections set accent = '#111111' where user_id = auth.uid()$$));
reset role;
update public.templates set is_active = true where slug = 'swiss';
select t.check('P4: popularity counts selections + saves', (select score from public.template_popularity() where template_slug = 'aurora') >= 2);

-- ===== Phase 5: CVs =====
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select t.check('P5: user can create a CV', not t.fails($$insert into public.resumes (title, template_slug, design, data) values ('My CV', 'aurora', '{"accent":"#7c3aed"}', '{"name":"Ayesha"}')$$));
select t.check('P5: new CV belongs to the signed-in user, version 1', (select user_id = auth.uid() and version = 1 from public.resumes limit 1));
select t.check('P5: cannot create a CV for someone else', t.fails($$insert into public.resumes (user_id, title, template_slug, design, data) values ('22222222-2222-2222-2222-222222222222', 'x', 'aurora', '{}', '{}')$$));
select t.check('P5: cannot choose own id/version (column grants)', t.fails($$insert into public.resumes (title, template_slug, design, data, version) values ('x', 'aurora', '{}', '{}', 99)$$));
select t.check('P5: unknown template rejected', t.fails($$insert into public.resumes (title, template_slug, design, data) values ('x', 'nope', '{}', '{}')$$));
select t.check('P5: empty title rejected', t.fails($$insert into public.resumes (title, template_slug, design, data) values ('   ', 'aurora', '{}', '{}')$$));
select t.check('P5: content must be a JSON object', t.fails($$insert into public.resumes (title, template_slug, design, data) values ('x', 'aurora', '{}', '[]')$$));
select t.check('P5: oversized content rejected', t.fails($$insert into public.resumes (title, template_slug, design, data) values ('x', 'aurora', '{}', jsonb_build_object('blob', repeat(md5(random()::text), 20000)))$$));
select t.check('P5: user can edit own CV', t.rows($$update public.resumes set data = '{"name":"Ayesha K"}' where title = 'My CV'$$) = 1);
select t.check('P5: editing bumps the version', (select version from public.resumes where title = 'My CV') = 2);
select t.rows($$update public.resumes set data = '{"name":"Ayesha K"}' where title = 'My CV'$$);
select t.check('P5: saving identical content keeps the version', (select version from public.resumes where title = 'My CV') = 2);
select t.check('P5: version-checked save detects a stale copy (0 rows)', t.rows($$update public.resumes set title = 'Stale' where title = 'My CV' and version = 1$$) = 0);
select t.check('P5: client cannot set version directly', t.fails($$update public.resumes set version = 1$$));
select t.check('P5: client cannot move a CV to another user', t.fails($$update public.resumes set user_id = '22222222-2222-2222-2222-222222222222'$$));
select t.check('P5: free plan blocked at the 2nd CV (Free = 1 CV)', t.fails($$insert into public.resumes (title, template_slug, design, data) values ('Two', 'mono', '{}', '{}')$$));
select t.check('P5: still 1 CV after the blocked insert', (select count(*) from public.resumes) = 1);
select t.check('P5: user can upload a photo in own folder', not t.fails($$insert into storage.objects (bucket_id, name, owner) values ('resume-photos', '11111111-1111-1111-1111-111111111111/r1/a.jpg', auth.uid())$$));
select t.check('P5: user cannot upload into another user''s folder', t.fails($$insert into storage.objects (bucket_id, name, owner) values ('resume-photos', '22222222-2222-2222-2222-222222222222/r1/a.jpg', auth.uid())$$));
select t.check('P5: users cannot call the limit trigger directly', t.fails($$select public.enforce_resume_limit()$$));
reset role;
insert into public.resumes (user_id, title, template_slug, design, data) values ('22222222-2222-2222-2222-222222222222', 'Bilal CV', 'mono', '{}', '{"name":"Bilal"}');
update public.subscriptions set plan = 'pro', status = 'active' where user_id = '22222222-2222-2222-2222-222222222222';
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select t.check('P5: users see only their own CVs', (select count(*) from public.resumes) = 1 and (select title from public.resumes) = 'Bilal CV');
select t.check('P5: cannot edit another user''s CV (0 rows)', t.rows($$update public.resumes set title = 'hacked' where user_id = '11111111-1111-1111-1111-111111111111'$$) = 0);
select t.check('P5: cannot delete another user''s CV (0 rows)', t.rows($$delete from public.resumes where user_id = '11111111-1111-1111-1111-111111111111'$$) = 0);
select t.check('P5: paid plan has no CV limit', not t.fails($$insert into public.resumes (title, template_slug, design, data) select 'CV ' || g, 'mono', '{}', '{}' from generate_series(1, 5) g$$));
select t.check('P5: user can delete own CV', t.rows($$delete from public.resumes where title = 'CV 5'$$) = 1);
reset role;
set role anon;
select t.check('P5: visitors cannot read any CVs', t.fails($$select count(*) from public.resumes$$));
reset role;
update public.subscriptions set plan = 'free' where user_id = '22222222-2222-2222-2222-222222222222';

-- ===== Plans without credits: AI access by plan + PDF downloads =====
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
create temp table if not exists p6 (k text primary key, v uuid);
grant all on p6 to authenticated;
select t.check('Plans: credits column removed', not exists (select 1 from information_schema.columns where table_name = 'subscriptions' and column_name = 'ai_credits'));
select t.check('Plans: Free plan has no AI', t.fails($$select public.start_ai_request('summary')$$));
reset role;
update public.subscriptions set plan = 'premium', status = 'active' where user_id = '11111111-1111-1111-1111-111111111111';
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into p6 values ('u1', public.start_ai_request('summary'));
select t.check('Plans: Premium can use editor AI', (select status from public.ai_usage where id = (select v from p6 where k = 'u1')) = 'pending');
select t.check('Plans: Premium cannot use Pro tools (cover letter)', t.fails($$select public.start_ai_request('cover_letter')$$));
select t.check('Plans: Premium cannot use the AI Resume Generator', t.fails($$select public.start_ai_request('resume_draft')$$));
select t.check('Plans: unknown AI tool rejected', t.fails($$select public.start_ai_request('hack')$$));
select t.check('Plans: failed request released', public.release_ai_usage((select v from p6 where k = 'u1')));
select t.check('Plans: release only once', not public.release_ai_usage((select v from p6 where k = 'u1')));
insert into p6 values ('u2', public.start_ai_request('improve'));
select t.check('Plans: completed request', public.complete_ai_usage((select v from p6 where k = 'u2')));
select t.check('Plans: completed request cannot be released', not public.release_ai_usage((select v from p6 where k = 'u2')));
select t.check('Plans: users cannot write usage rows directly', t.fails($$insert into public.ai_usage (user_id, feature) values (auth.uid(), 'summary')$$));
select t.check('Plans: users cannot change their plan', t.fails($$update public.subscriptions set plan = 'pro'$$));
reset role;
insert into public.ai_usage (user_id, feature, status, created_at) select '11111111-1111-1111-1111-111111111111', 'summary', 'completed', now() - interval '2 hours' from generate_series(1, 300);
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select t.check('Plans: no daily AI limit (request after 300 today still allowed)', not t.fails($$select public.start_ai_request('summary')$$));
reset role;
delete from public.ai_usage where user_id = '11111111-1111-1111-1111-111111111111';
update public.subscriptions set plan = 'pro' where user_id = '11111111-1111-1111-1111-111111111111';
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select t.check('Plans: Pro can use Pro tools', not t.fails($$select public.start_ai_request('cover_letter')$$) and not t.fails($$select public.start_ai_request('resume_draft')$$));
select t.check('Plans: Pro has unlimited PDF downloads', public.record_pdf_download(null) is null and public.pdf_downloads_left() is null);
reset role;
update public.subscriptions set plan = 'pro', status = 'canceled' where user_id = '11111111-1111-1111-1111-111111111111';
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select t.check('Plans: canceled subscription falls back to Free (no AI)', t.fails($$select public.start_ai_request('summary')$$));
select t.check('Plans: Free downloads left this month = 3 (the Pro download counted before)', public.pdf_downloads_left() = 2);
select t.check('Plans: Free download 2 of 3', public.record_pdf_download((select id from public.resumes limit 1)) = 1);
select t.check('Plans: Free download 3 of 3', public.record_pdf_download(null) = 0);
select t.check('Plans: 4th download this month blocked', t.fails($$select public.record_pdf_download(null)$$));
select t.check('Plans: downloads left = 0', public.pdf_downloads_left() = 0);
select t.check('Plans: users cannot add download rows directly', t.fails($$insert into public.pdf_downloads (user_id) values (auth.uid())$$));
select t.check('Plans: users cannot delete download rows', t.fails($$delete from public.pdf_downloads$$));
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select t.check('Plans: other users cannot see someone else''s downloads or AI usage', (select count(*) from public.pdf_downloads where user_id = '11111111-1111-1111-1111-111111111111') = 0 and (select count(*) from public.ai_usage where user_id = '11111111-1111-1111-1111-111111111111') = 0);
select t.check('Plans: other users cannot release someone else''s request', not public.release_ai_usage((select v from p6 where k = 'u2')));
select t.check('Plans: internal plan lookup is not callable by users', t.fails($$select public.effective_plan('11111111-1111-1111-1111-111111111111')$$));
reset role;
update public.subscriptions set plan = 'free', status = 'active' where user_id = '11111111-1111-1111-1111-111111111111';
set role authenticated;
-- cover letters
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select t.check('P6: user can save a cover letter linked to own CV', not t.fails($$insert into public.cover_letters (resume_id, title, company, job_title, body) values ((select id from public.resumes limit 1), 'Letter', 'Acme', 'Dev', 'Dear team')$$));
select t.check('P6: empty cover letter rejected', t.fails($$insert into public.cover_letters (title, body) values ('x', '')$$));
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select t.check('P6: cannot link a cover letter to a CV that isn''t theirs', t.fails($$insert into public.cover_letters (resume_id, title, body) values ('00000000-0000-0000-0000-000000000000', 'x', 'y')$$));
select t.check('P6: cannot see another user''s cover letters', (select count(*) from public.cover_letters) = 0);
select t.check('P6: cannot create a cover letter for someone else', t.fails($$insert into public.cover_letters (user_id, title, body) values ('11111111-1111-1111-1111-111111111111', 'x', 'y')$$));
reset role;
select t.check('P6: linking to another user''s CV is blocked', t.fails($$insert into public.cover_letters (user_id, resume_id, title, body) values ('22222222-2222-2222-2222-222222222222', (select id from public.resumes where user_id = '11111111-1111-1111-1111-111111111111' limit 1), 'x', 'y')$$));
set role anon;
select t.check('Plans: visitors cannot start AI requests or record downloads', t.fails($$select public.start_ai_request('summary')$$) and t.fails($$select public.record_pdf_download(null)$$));
reset role;

-- ===== Phase 11: Super admin =====
insert into auth.users (id, email, raw_user_meta_data, last_sign_in_at) values
 ('33333333-3333-3333-3333-333333333333', 'owner@example.com', '{"full_name":"Site Owner"}', now()),
 ('44444444-4444-4444-4444-444444444444', 'manager@example.com', '{"full_name":"Team Admin"}', now()),
 ('55555555-5555-5555-5555-555555555555', 'helper@example.com', '{"full_name":"Support Agent"}', now());
-- the first super admin is created in the SQL editor (documented in SETUP)
insert into public.user_roles (user_id, role) values ('33333333-3333-3333-3333-333333333333', 'super_admin');

-- normal user A
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select t.check('Admin: normal user is not admin', not public.is_admin());
select t.check('Admin: normal user cannot read the overview', t.fails($$select public.admin_overview()$$));
select t.check('Admin: normal user cannot list users', t.fails($$select * from public.admin_list_users()$$));
select t.check('Admin: normal user cannot read another user''s details', t.fails($$select public.admin_user_detail('22222222-2222-2222-2222-222222222222')$$));
select t.check('Admin: normal user cannot make themselves admin (table)', t.fails($$insert into public.user_roles (user_id, role) values (auth.uid(), 'super_admin')$$));
select t.check('Admin: normal user cannot make themselves admin (function)', t.fails($$select public.admin_set_role(auth.uid(), 'super_admin')$$));
select t.check('Admin: normal user cannot change plans or prices', t.fails($$select public.admin_upsert_plan('{"id":"premium","name":"Premium","tier":"premium","price_monthly":0}')$$) and t.fails($$update public.plans set price_monthly = 0$$));
select t.check('Admin: normal user cannot change settings', t.fails($$select public.admin_update_settings('{"maintenance_mode":true}')$$) and t.fails($$update public.platform_settings set maintenance_mode = true$$));
select t.check('Admin: normal user cannot suspend anyone', t.fails($$select public.admin_set_account_status('22222222-2222-2222-2222-222222222222', 'suspended')$$));
select t.check('Admin: normal user cannot upgrade their own subscription', t.fails($$select public.admin_update_subscription(auth.uid(), 'pro', 'active')$$));
select t.check('Admin: normal user cannot write or read the audit log', t.fails($$select public.admin_log('x', 'y', 'z')$$) and t.fails($$select public.write_audit('x', 'y', 'z', '{}')$$) and (select count(*) from public.admin_audit_log) = 0);
select t.check('Admin: normal user cannot read other profiles', (select count(*) from public.profiles) = 1);
select t.check('Admin: normal user sees only their own role (none)', (select count(*) from public.user_roles) = 0);
select t.check('Admin: my_access shows the Free plan', (public.my_access() ->> 'tier') = 'free' and public.my_access() ->> 'role' is null);
select t.check('Admin: public can read plans and settings (nothing secret)', (select count(*) from public.plans) = 3 and (select app_name from public.platform_settings) = 'ResumeNest');
reset role;
set role anon;
select t.check('Admin: visitors cannot call admin functions', t.fails($$select public.admin_overview()$$) and t.fails($$select public.is_admin()$$));
reset role;

-- super admin C
set role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
select t.check('Admin: super admin recognised', public.is_admin('super_admin') and public.admin_role() = 'super_admin');
select t.check('Admin: overview counts real users', (public.admin_overview() ->> 'total_users')::int = 5 and (public.admin_overview() ->> 'mrr')::numeric = 0 and (public.admin_overview() ->> 'payments_total')::int = 0);
select t.check('Admin: list users + search', (select count(*) from public.admin_list_users()) = 5 and (select count(*) from public.admin_list_users('bilal')) = 1 and (select total_count from public.admin_list_users('', '', '', '', 2, 0) limit 1) = 5);
select t.check('Admin: filter users by role', (select count(*) from public.admin_list_users('', '', '', 'super_admin')) = 1);
select t.check('Admin: user detail (counts, no CV content)', (public.admin_user_detail('22222222-2222-2222-2222-222222222222') ->> 'email') = 'bilal@example.com' and public.admin_user_detail('22222222-2222-2222-2222-222222222222') ? 'counts' and not (public.admin_user_detail('22222222-2222-2222-2222-222222222222')::text like '%"data"%'));
select t.check('Admin: admins read profiles via RLS', (select count(*) from public.profiles) = 5);
select t.check('Admin: CV content stays private even for admins', (select count(*) from public.resumes where user_id <> auth.uid()) = 0);
select t.check('Admin: timeseries works', (select count(*) from public.admin_timeseries('signups', 30)) = 30 and (select sum(value) from public.admin_timeseries('signups', 30)) >= 3);
select t.check('Admin: AI + plan reports', (public.admin_ai_report(30) ? 'by_feature') and (public.admin_plan_report() -> 'plans') is not null);
select public.admin_set_role('44444444-4444-4444-4444-444444444444', 'admin');
select public.admin_set_role('55555555-5555-5555-5555-555555555555', 'support');
select t.check('Admin: super admin grants roles (audited)', (select count(*) from public.user_roles) = 3 and (select count(*) from public.admin_audit_log where action = 'user.role') = 2);
select t.check('Admin: super admin cannot remove their own role', t.fails($$select public.admin_set_role(auth.uid(), null)$$));
-- pricing
select public.admin_upsert_plan('{"id":"premium","name":"Premium","tier":"premium","price_monthly":9,"price_yearly":6,"features":["All templates"],"resume_limit":null,"pdf_monthly_limit":null,"ai_daily_limit":80,"highlighted":true,"badge":"Most Popular","sort_order":2}');
select t.check('Admin: price change saved', (select price_monthly from public.plans where id = 'premium') = 9);
select t.check('Admin: price change audited with before/after', (select (details -> 'before' ->> 'price_monthly')::numeric = 7 and (details -> 'after' ->> 'price_monthly')::numeric = 9 from public.admin_audit_log where action = 'plan.update' order by id desc limit 1));
select t.check('Admin: base plan tier is locked', t.fails($$select public.admin_upsert_plan('{"id":"premium","name":"Premium","tier":"free"}')$$));
select t.check('Admin: Free plan must stay free', t.fails($$select public.admin_upsert_plan('{"id":"free","name":"Free","tier":"free","price_monthly":3,"resume_limit":1,"pdf_monthly_limit":3}')$$));
select t.check('Admin: invalid plan id rejected', t.fails($$select public.admin_upsert_plan('{"id":"Bad Id!","name":"x","tier":"pro"}')$$));
select public.admin_upsert_plan('{"id":"student","name":"Student","tier":"premium","price_monthly":3,"price_yearly":2,"features":["Premium for students"],"resume_limit":5,"pdf_monthly_limit":10,"ai_daily_limit":20,"sort_order":4}');
select t.check('Admin: new plan created', (select tier from public.plans where id = 'student') = 'premium');
-- settings
select public.admin_update_settings('{"app_name":"HireKit","announcement_active":true,"announcement_text":"New templates!"}');
select t.check('Admin: settings saved + audited with what changed', (select app_name from public.platform_settings) = 'HireKit' and (select details -> 'changed' ? 'app_name' and not (details -> 'changed' ? 'maintenance_mode') from public.admin_audit_log where action = 'settings.update' order by id desc limit 1));
-- templates + categories
select public.admin_upsert_category('Healthcare', null, 11, true);
select public.admin_upsert_template('{"slug":"aurora","name":"Aurora Plus","category":"Healthcare"}');
select t.check('Admin: template renamed + moved to a new category', (select name = 'Aurora Plus' and category = 'Healthcare' from public.templates where slug = 'aurora'));
select t.check('Admin: category in use cannot be deleted', t.fails($$select public.admin_delete_category('Healthcare')$$));
select public.admin_upsert_template('{"slug":"aurora-teal","name":"Aurora Teal","category":"Modern","layout_component":"modern","color_options":["#0f766e"],"is_premium":true}');
select t.check('Admin: new template from an existing layout', (select is_premium and layout_component = 'modern' and color_options ->> 0 = '#0f766e' from public.templates where slug = 'aurora-teal'));
select t.check('Admin: template with unknown layout rejected', t.fails($$select public.admin_upsert_template('{"slug":"nope-x","name":"Nope","category":"Modern","layout_component":"does-not-exist"}')$$));
select public.admin_upsert_template('{"slug":"aurora-teal","is_active":false}');
select t.check('Admin: template deactivated', (select not is_active from public.templates where slug = 'aurora-teal'));
select public.admin_upsert_cover_letter_template('{"name":"Short and sweet","body":"Dear {{company}} team, I would love to join as {{job_title}}. {{name}}","is_active":false}');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select t.check('Admin: users see only active cover letter templates', (select count(*) from public.cover_letter_templates) = 3);
select t.check('Admin: users cannot see inactive templates', (select count(*) from public.templates where slug = 'aurora-teal') = 0);
reset role;

-- admin D (not super)
set role authenticated;
select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
select public.admin_update_subscription('11111111-1111-1111-1111-111111111111', 'premium', 'active', 'monthly', null);
select t.check('Admin: admin changes a subscription (audited)', (select plan from public.subscriptions where user_id = '11111111-1111-1111-1111-111111111111') = 'premium' and exists (select 1 from public.admin_audit_log where action = 'subscription.update' and admin_email = 'manager@example.com'));
select t.check('Admin: admin cannot change prices', t.fails($$select public.admin_upsert_plan('{"id":"premium","name":"Premium","tier":"premium","price_monthly":1}')$$));
select t.check('Admin: admin cannot change settings', t.fails($$select public.admin_update_settings('{"maintenance_mode":true}')$$));
select t.check('Admin: admin cannot grant roles', t.fails($$select public.admin_set_role('11111111-1111-1111-1111-111111111111', 'admin')$$));
select t.check('Admin: admin cannot suspend a super admin', t.fails($$select public.admin_set_account_status('33333333-3333-3333-3333-333333333333', 'suspended')$$));
select public.admin_set_account_status('22222222-2222-2222-2222-222222222222', 'suspended', 'Spam');
select t.check('Admin: admin suspends a user (audited with reason)', (select account_status from public.profiles where id = '22222222-2222-2222-2222-222222222222') = 'suspended' and (select details ->> 'reason' from public.admin_audit_log where action = 'user.suspend' order by id desc limit 1) = 'Spam');
select t.check('Admin: audit log cannot be edited or deleted', t.fails($$update public.admin_audit_log set action = 'x'$$) and t.fails($$delete from public.admin_audit_log$$));
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select t.check('Admin: suspended user cannot use AI', t.fails($$select public.start_ai_request('summary')$$));
select t.check('Admin: suspended user sees status in my_access', (public.my_access() ->> 'account_status') = 'suspended');
select t.check('Admin: user cannot unsuspend themselves', t.fails($$update public.profiles set account_status = 'active' where id = auth.uid()$$));
reset role;
-- plan changes reach the user
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select t.check('Admin: upgraded user now has Premium access', (public.my_access() ->> 'tier') = 'premium');
select t.check('Admin: no AI limit in plan access', not (public.my_access() ? 'ai_daily_limit'));
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
select public.admin_update_subscription('11111111-1111-1111-1111-111111111111', 'student', 'active', 'yearly', null);
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select t.check('Admin: custom plan limits apply (Student: 10 downloads)', (public.my_access() ->> 'tier') = 'premium' and public.pdf_downloads_left() = 10 - (select count(*) from public.pdf_downloads where user_id = auth.uid() and created_at >= date_trunc('month', now())));
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
select t.check('Admin: MRR uses plan prices (Student yearly $2)', (public.admin_overview() ->> 'mrr')::numeric = 2);
select public.admin_update_settings('{"ai_enabled":false}');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select t.check('Admin: AI switched off platform-wide', t.fails($$select public.start_ai_request('summary')$$));
reset role;
-- support E: read-only
set role authenticated;
select set_config('request.jwt.claim.sub', '55555555-5555-5555-5555-555555555555', false);
select t.check('Admin: support can read the dashboard and logs', (public.admin_overview() ->> 'total_users')::int = 5 and (select count(*) from public.admin_audit_log) > 0);
select t.check('Admin: support cannot suspend or change subscriptions', t.fails($$select public.admin_set_account_status('11111111-1111-1111-1111-111111111111', 'suspended')$$) and t.fails($$select public.admin_update_subscription('11111111-1111-1111-1111-111111111111', 'pro', 'active')$$));
select t.check('Admin: support cannot edit templates', t.fails($$select public.admin_upsert_template('{"slug":"aurora","name":"x"}')$$));
reset role;
update public.platform_settings set ai_enabled = true;
update public.subscriptions set plan = 'free', status = 'active' where user_id = '11111111-1111-1111-1111-111111111111';

-- ===== email change sync + account deletion =====
update auth.users set email = 'ayesha.new@example.com' where id = '11111111-1111-1111-1111-111111111111';
select t.check('Confirmed email change syncs to profile', (select email from public.profiles where id = '11111111-1111-1111-1111-111111111111') = 'ayesha.new@example.com');
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select t.check('Deleting the user removes all of their rows',
  (select count(*) from public.profiles where id = '11111111-1111-1111-1111-111111111111') = 0
  and (select count(*) from public.user_preferences where user_id = '11111111-1111-1111-1111-111111111111') = 0
  and (select count(*) from public.user_activity where user_id = '11111111-1111-1111-1111-111111111111') = 0
  and (select count(*) from public.user_onboarding where user_id = '11111111-1111-1111-1111-111111111111') = 0
  and (select count(*) from public.subscriptions where user_id = '11111111-1111-1111-1111-111111111111') = 0
  and (select count(*) from public.saved_templates where user_id = '11111111-1111-1111-1111-111111111111') = 0
  and (select count(*) from public.user_template_selections where user_id = '11111111-1111-1111-1111-111111111111') = 0
  and (select count(*) from public.resumes where user_id = '11111111-1111-1111-1111-111111111111') = 0);
select t.check('Admin: deleting a user keeps the audit log (admin_id kept, entries not removed)', (select count(*) from public.admin_audit_log) >= 10);
select t.check('Other user data untouched by deletion', (select count(*) from public.profiles) = 4 and (select count(*) from public.profiles where id = '22222222-2222-2222-2222-222222222222') = 1);

-- ===== Phase 10: payments =====
insert into auth.users (id, email, raw_user_meta_data) values
 ('66666666-6666-6666-6666-666666666666', 'pay@example.com', '{"full_name":"Pay Er","country":"Pakistan"}'),
 ('77777777-7777-7777-7777-777777777777', 'other@example.com', '{"full_name":"Other","country":"Pakistan"}');
update public.plans set price_monthly = 7, price_yearly = 5, price_pkr_monthly = 1999, price_pkr_yearly = 1499, is_active = true, is_public = true where id = 'premium';
update public.plans set price_monthly = 15, price_yearly = 12, price_pkr_monthly = 3999, price_pkr_yearly = 2999 where id = 'pro';

-- Users cannot touch billing directly
set role authenticated;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
select t.check('Pay: users cannot create checkouts directly', t.fails($$select public.billing_create_checkout(auth.uid(), 'pro', 'monthly', 'safepay')$$));
select t.check('Pay: users cannot apply payments', t.fails($$select public.billing_apply_payment(gen_random_uuid(), 'x', 1, 'USD')$$));
select t.check('Pay: users cannot insert payments or invoices', t.fails($$insert into public.payments (user_id, amount, status) values (auth.uid(), 1, 'succeeded')$$) and t.fails($$insert into public.invoices (number, payment_id, plan_name, billing_interval, period_start, period_end, amount, currency, provider) values ('x', gen_random_uuid(), 'x', 'monthly', now(), now(), 1, 'USD', 'x')$$));
select t.check('Pay: users cannot read webhook events', t.fails($$select * from public.payment_events$$));
select t.check('Pay: users cannot extend their own period', t.fails($$update public.subscriptions set current_period_end = now() + interval '10 years'$$));
reset role;

set role service_role;
-- New Safepay checkout: price from the database, in PKR
create temp table pay (k text primary key, v jsonb);
grant all on pay to service_role;
insert into pay values ('c1', public.billing_create_checkout('66666666-6666-6666-6666-666666666666', 'premium', 'monthly', 'safepay'));
select t.check('Pay: Safepay checkout charges the PKR price from the plan', (select v ->> 'currency' = 'PKR' and (v ->> 'amount')::numeric = 1999 and v ->> 'kind' = 'new' from pay where k = 'c1'));
insert into pay values ('c1y', public.billing_create_checkout('66666666-6666-6666-6666-666666666666', 'premium', 'yearly', 'stripe'));
select t.check('Pay: yearly Stripe checkout = 12 x yearly monthly price in USD', (select (v ->> 'amount')::numeric = 60 and v ->> 'currency' = 'USD' from pay where k = 'c1y'));
select t.check('Pay: starting a new checkout closes the older open one', (select status from public.checkout_sessions where id = (select (v ->> 'id')::uuid from pay where k = 'c1')) = 'canceled');
delete from pay where k = 'c1';
insert into pay values ('c1', public.billing_create_checkout('66666666-6666-6666-6666-666666666666', 'premium', 'monthly', 'safepay'));
select t.check('Pay: free plan cannot be bought', t.fails($$select public.billing_create_checkout('66666666-6666-6666-6666-666666666666', 'free', 'monthly', 'safepay')$$));
select t.check('Pay: unknown gateway refused', t.fails($$select public.billing_create_checkout('66666666-6666-6666-6666-666666666666', 'pro', 'monthly', 'paypal')$$));
select public.billing_attach_ref((select (v ->> 'id')::uuid from pay where k = 'c1'), 'track_1');
select t.check('Pay: gateway reference can only be attached once', t.fails($$select public.billing_attach_ref((select (v ->> 'id')::uuid from pay where k = 'c1'), 'track_other')$$));
select t.check('Pay: wrong amount is never applied', t.fails($$select public.billing_apply_payment((select (v ->> 'id')::uuid from pay where k = 'c1'), 'track_1', 1, 'PKR')$$));
select t.check('Pay: wrong currency is never applied', t.fails($$select public.billing_apply_payment((select (v ->> 'id')::uuid from pay where k = 'c1'), 'track_1', 1999, 'USD')$$));
select t.check('Pay: still Free before a verified payment', public.effective_plan('66666666-6666-6666-6666-666666666666') = 'free');
insert into pay values ('a1', public.billing_apply_payment((select (v ->> 'id')::uuid from pay where k = 'c1'), 'track_1', 1999, 'PKR'));
select t.check('Pay: verified payment activates Premium', public.effective_plan('66666666-6666-6666-6666-666666666666') = 'premium' and (select v ->> 'status' from pay where k = 'a1') = 'applied');
select t.check('Pay: one-month period set', (select current_period_end between now() + interval '27 days' and now() + interval '32 days' and provider = 'safepay' from public.subscriptions where user_id = '66666666-6666-6666-6666-666666666666'));
select t.check('Pay: invoice created with number, amount and seller details', (select count(*) = 1 and bool_and(number ~ '^INV-[0-9]{4}-[0-9]{6}$' and amount = 1999 and currency = 'PKR' and seller ? 'name' and customer_email = 'pay@example.com') from public.invoices where user_id = '66666666-6666-6666-6666-666666666666'));
select t.check('Pay: payment stored with USD value for reports', (select amount_usd = round(1999 / 280.0, 2) from public.payments where provider_payment_id = 'track_1'));
insert into pay values ('a1dup', public.billing_apply_payment((select (v ->> 'id')::uuid from pay where k = 'c1'), 'track_1', 1999, 'PKR'));
select t.check('Pay: duplicate payment (same gateway id) is ignored', (select v ->> 'status' from pay where k = 'a1dup') = 'duplicate' and (select count(*) from public.payments where user_id = '66666666-6666-6666-6666-666666666666') = 1 and (select count(*) from public.invoices where user_id = '66666666-6666-6666-6666-666666666666') = 1);
select t.check('Pay: a paid Safepay checkout cannot be reused with another payment id', t.fails($$select public.billing_apply_payment((select (v ->> 'id')::uuid from pay where k = 'c1'), 'track_again', 1999, 'PKR')$$));
select t.check('Pay: webhook event claimed once', public.billing_claim_event('safepay', 'evt_1', 'payment.succeeded') and not public.billing_claim_event('safepay', 'evt_1', 'payment.succeeded'));

-- Renewal extends from the current end
insert into pay values ('end1', to_jsonb((select current_period_end from public.subscriptions where user_id = '66666666-6666-6666-6666-666666666666')));
insert into pay values ('c2', public.billing_create_checkout('66666666-6666-6666-6666-666666666666', 'premium', 'monthly', 'safepay'));
select t.check('Pay: same plan again = renewal', (select v ->> 'kind' from pay where k = 'c2') = 'renewal');
select public.billing_apply_payment((select (v ->> 'id')::uuid from pay where k = 'c2'), 'track_2', 1999, 'PKR');
select t.check('Pay: renewal adds a month after the current end', (select current_period_end > ((select v #>> '{}' from pay where k = 'end1')::timestamptz + interval '27 days') from public.subscriptions where user_id = '66666666-6666-6666-6666-666666666666'));

-- Upgrade: starts now, unused value becomes bonus days
insert into pay values ('c3', public.billing_create_checkout('66666666-6666-6666-6666-666666666666', 'pro', 'monthly', 'safepay'));
select t.check('Pay: more expensive plan = upgrade', (select v ->> 'kind' from pay where k = 'c3') = 'upgrade');
select public.billing_apply_payment((select (v ->> 'id')::uuid from pay where k = 'c3'), 'track_3', 3999, 'PKR');
select t.check('Pay: upgrade is immediate', public.effective_plan('66666666-6666-6666-6666-666666666666') = 'pro');
select t.check('Pay: upgrade gives bonus days for the unused old plan', (select current_period_end > now() + interval '35 days' from public.subscriptions where user_id = '66666666-6666-6666-6666-666666666666'));

-- Downgrade: scheduled for the end of the paid period
insert into pay values ('c4', public.billing_create_checkout('66666666-6666-6666-6666-666666666666', 'premium', 'monthly', 'safepay'));
select t.check('Pay: cheaper plan = downgrade', (select v ->> 'kind' from pay where k = 'c4') = 'downgrade');
insert into pay values ('a4', public.billing_apply_payment((select (v ->> 'id')::uuid from pay where k = 'c4'), 'track_4', 1999, 'PKR'));
select t.check('Pay: downgrade keeps Pro until the period ends', public.effective_plan('66666666-6666-6666-6666-666666666666') = 'pro' and (select (v ->> 'scheduled')::boolean from pay where k = 'a4'));
select t.check('Pay: downgrade is scheduled', (select scheduled_plan = 'premium' and scheduled_period_end > current_period_end from public.subscriptions where user_id = '66666666-6666-6666-6666-666666666666'));
select public.billing_set_cancel('66666666-6666-6666-6666-666666666666', true);
select t.check('Pay: cancel keeps the prepaid scheduled plan', (select scheduled_plan = 'premium' from public.subscriptions where user_id = '66666666-6666-6666-6666-666666666666'));
select t.check('Pay: cannot resume over a scheduled change', t.fails($$select public.billing_set_cancel('66666666-6666-6666-6666-666666666666', false)$$));
-- Time passes: current period ends
reset role;
update public.subscriptions set current_period_end = now() - interval '1 minute' where user_id = '66666666-6666-6666-6666-666666666666';
set role service_role;
select t.check('Pay: after the period the scheduled plan takes over', public.effective_plan('66666666-6666-6666-6666-666666666666') = 'premium');
select public.billing_expire_due();
select t.check('Pay: housekeeping switches to the scheduled plan', (select plan = 'premium' and status = 'active' and scheduled_plan is null from public.subscriptions where user_id = '66666666-6666-6666-6666-666666666666'));
reset role;
update public.subscriptions set current_period_end = now() - interval '1 minute' where user_id = '66666666-6666-6666-6666-666666666666';
set role service_role;
select t.check('Pay: expired period = Free', public.effective_plan('66666666-6666-6666-6666-666666666666') = 'free');
select public.billing_expire_due();
select t.check('Pay: housekeeping marks it expired', (select status from public.subscriptions where user_id = '66666666-6666-6666-6666-666666666666') = 'expired');

-- Stripe: renewals, failures, grace period, ended subscription
insert into pay values ('s1', public.billing_create_checkout('77777777-7777-7777-7777-777777777777', 'pro', 'monthly', 'stripe'));
select public.billing_attach_ref((select (v ->> 'id')::uuid from pay where k = 's1'), 'cs_test_1');
select public.billing_apply_payment((select (v ->> 'id')::uuid from pay where k = 's1'), 'in_1', 15, 'USD', now() + interval '30 days', 'sub_1', 'cus_1');
select t.check('Pay: Stripe subscription active with Stripe period end', (select plan = 'pro' and provider = 'stripe' and provider_subscription_id = 'sub_1' and provider_customer_id = 'cus_1' from public.subscriptions where user_id = '77777777-7777-7777-7777-777777777777'));
select t.check('Pay: a second Stripe subscription for the same plan is refused (no double charge)', t.fails($$select public.billing_create_checkout('77777777-7777-7777-7777-777777777777', 'pro', 'monthly', 'stripe')$$));
select t.check('Pay: renewal found by Stripe subscription id', public.billing_checkout_for_subscription('sub_1') = (select (v ->> 'id')::uuid from pay where k = 's1'));
select public.billing_apply_payment(public.billing_checkout_for_subscription('sub_1'), 'in_2', 15, 'USD', now() + interval '60 days', 'sub_1');
select t.check('Pay: Stripe renewal extends to the new period and adds an invoice', (select current_period_end > now() + interval '59 days' from public.subscriptions where user_id = '77777777-7777-7777-7777-777777777777') and (select count(*) from public.invoices where user_id = '77777777-7777-7777-7777-777777777777') = 2);
select t.check('Pay: renewal of an old Stripe subscription cannot change the plan', t.fails($$select public.billing_apply_payment(public.billing_checkout_for_subscription('sub_1'), 'in_old', 15, 'USD', now() + interval '90 days', 'sub_old')$$));
select public.billing_record_failure(public.billing_checkout_for_subscription('sub_1'), 'in_3', 'Card declined', 'sub_1');
select public.billing_record_failure(public.billing_checkout_for_subscription('sub_1'), 'in_3', 'Card declined', 'sub_1');
select t.check('Pay: failed renewal = past_due, recorded once', (select status = 'past_due' and payment_failure_message = 'Card declined' from public.subscriptions where user_id = '77777777-7777-7777-7777-777777777777') and (select count(*) from public.payments where provider_payment_id = 'in_3' and status = 'failed') = 1);
reset role;
update public.subscriptions set current_period_end = now() - interval '1 day' where user_id = '77777777-7777-7777-7777-777777777777';
set role service_role;
select t.check('Pay: past_due keeps access during the grace period', public.effective_plan('77777777-7777-7777-7777-777777777777') = 'pro');
reset role;
update public.subscriptions set current_period_end = now() - interval '4 days' where user_id = '77777777-7777-7777-7777-777777777777';
set role service_role;
select t.check('Pay: after the grace period = Free', public.effective_plan('77777777-7777-7777-7777-777777777777') = 'free');
select public.billing_subscription_ended('sub_1');
select t.check('Pay: Stripe ended subscription = expired', (select status from public.subscriptions where user_id = '77777777-7777-7777-7777-777777777777') = 'expired');

-- Users read only their own billing
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
select t.check('Pay: user sees only their own payments, invoices and checkouts',
  (select count(*) from public.payments where user_id <> auth.uid()) = 0 and (select count(*) from public.invoices where user_id <> auth.uid()) = 0
  and (select count(*) from public.checkout_sessions where user_id <> auth.uid()) = 0 and (select count(*) from public.invoices) = 4);
select t.check('Pay: my_billing shows plan, period and usage (no AI limits or credits)', (select (b -> 'subscription' ->> 'status') = 'expired' and b ? 'usage' and not (b::text ~* 'credit|daily_limit') from (select public.my_billing() b) x));
reset role;

-- ===== Phase 12: security audit =====
set role authenticated;
select set_config('request.jwt.claim.sub', '77777777-7777-7777-7777-777777777777', false);
reset role;
update public.subscriptions set plan = 'pro', status = 'active', current_period_end = null, provider = 'manual' where user_id = '77777777-7777-7777-7777-777777777777';
set role authenticated;
select set_config('request.jwt.claim.sub', '77777777-7777-7777-7777-777777777777', false);
select count(public.start_ai_request('summary')) from generate_series(1, 12);
select t.check('Audit: 13th AI request in one minute is refused (shared limit, all servers)', t.fails($$select public.start_ai_request('summary')$$));
reset role;
-- refunds (super admin only)
set role authenticated;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
select t.check('Refund: normal users cannot mark refunds', t.fails($$select public.admin_mark_refunded((select id from public.payments where provider_payment_id = 'track_1'))$$));
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
select public.admin_mark_refunded((select id from public.payments where provider_payment_id = 'track_1'), false, 'First-week refund');
reset role;
select t.check('Refund: payment and invoice marked refunded, audit logged',
  (select status from public.payments where provider_payment_id = 'track_1') = 'refunded'
  and (select i.status from public.invoices i join public.payments p on p.id = i.payment_id where p.provider_payment_id = 'track_1') = 'refunded'
  and exists (select 1 from public.admin_audit_log where action = 'payment.refund'));
set role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
select t.check('Refund: a payment cannot be refunded twice', t.fails($$select public.admin_mark_refunded((select id from public.payments where provider_payment_id = 'track_1'))$$));
reset role;
select t.check('Audit: every table in public has Row Level Security on',
  not exists (select 1 from pg_tables where schemaname = 'public' and not rowsecurity));
select t.check('Audit: no SECURITY DEFINER function in public is missing a fixed search_path',
  not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
               where n.nspname = 'public' and p.prosecdef
                 and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')));
select t.check('Audit: anonymous visitors cannot run any billing or admin write function',
  not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
               where n.nspname = 'public' and (p.proname like 'billing\_%' or p.proname in ('admin_set_role', 'admin_upsert_plan', 'admin_update_settings', 'admin_set_account_status', 'admin_update_subscription'))
                 and has_function_privilege('anon', p.oid, 'execute')));
insert into storage.objects (bucket_id, name, owner) values
  ('resume-photos', '77777777-7777-7777-7777-777777777777/r9/photo.jpg', '77777777-7777-7777-7777-777777777777'),
  ('avatars', '77777777-7777-7777-7777-777777777777/me.png', '77777777-7777-7777-7777-777777777777');
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.check('Audit: visitors cannot list anyone''s CV photos or avatars', (select count(*) from storage.objects where bucket_id in ('resume-photos', 'avatars')) = 0);
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
select t.check('Audit: users cannot list other users'' photos', (select count(*) from storage.objects where name like '77777777%') = 0);
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '77777777-7777-7777-7777-777777777777', false);
select t.check('Audit: users can list their own photos (to replace/delete them)', (select count(*) from storage.objects where name like '77777777%') = 2);
reset role;

\o
\pset format unaligned
\pset tuples_only on
select case when ok then 'PASS  ' else 'FAIL  ' end || name from t.results;
select (select count(*) from t.results where ok) || ' passed, ' || (select count(*) from t.results where not ok) || ' failed';
