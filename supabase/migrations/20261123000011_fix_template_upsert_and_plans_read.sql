-- Upsert (insert ... on conflict do update) sets every sent column, including user_id.
-- RLS still forces user_id = auth.uid() on both USING and WITH CHECK, so a user can't move a row to someone else.
grant update (user_id) on public.user_template_selections to authenticated;

-- The plans read policy calls is_admin(); visitors who aren't logged in need to be able to run it.
-- For them auth.uid() is null, so it simply returns false.
grant execute on function public.is_admin(text) to anon;
