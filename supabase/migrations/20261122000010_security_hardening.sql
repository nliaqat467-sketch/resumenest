-- =====================================================================
-- Phase 12 — security hardening (from the pre-launch audit)
-- =====================================================================

-- Storage listing: the "publicly readable" SELECT policies let anyone LIST every
-- file in the avatars / resume-photos buckets (all users' folders). Public buckets
-- don't need a SELECT policy to serve a file by its exact URL, so listing is now
-- limited to the owner's own folder. Photos still display everywhere by URL.
drop policy if exists "Avatar images are publicly readable" on storage.objects;
drop policy if exists "CV photos are publicly readable" on storage.objects;

create policy "Users can list their own avatar files"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users can list their own CV photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'resume-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- AI abuse protection shared by every server instance: at most 12 AI requests per user per minute.
-- (Not a credit or daily limit — paid plans have no AI caps. It only stops scripts and runaway loops,
-- and works even when the app runs on many serverless instances with separate memory.)
create or replace function public.start_ai_request(p_feature text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  tier text;
  needed text := public.ai_feature_plan(p_feature);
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
  tier := public.plan_tier(public.effective_plan(uid));
  if not (tier = 'pro' or (needed = 'premium' and tier = 'premium')) then
    raise exception 'ai_plan_required' using errcode = 'P0001', hint = needed;
  end if;
  perform pg_advisory_xact_lock(hashtext('ai:' || uid::text));
  if (select count(*) from public.ai_usage where user_id = uid and created_at > now() - interval '1 minute') >= 12 then
    raise exception 'ai_rate_limited' using errcode = 'P0001';
  end if;
  insert into public.ai_usage (user_id, feature) values (uid, p_feature) returning id into usage_id;
  return usage_id;
end;
$$;

-- Refunds: money is returned in the Stripe / Safepay dashboard; this records it here (super admins).
-- Marks the payment and its invoice refunded, optionally ends the plan now, and writes the audit log.
create or replace function public.admin_mark_refunded(p_payment uuid, p_end_plan boolean default false, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pay public.payments;
begin
  perform public.require_admin('super_admin');
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null then raise exception 'payment_not_found' using errcode = 'P0002'; end if;
  if pay.status <> 'succeeded' then raise exception 'not_refundable' using errcode = 'P0001'; end if;
  update public.payments set status = 'refunded', failure_reason = left(coalesce(p_note, 'Refunded'), 300) where id = pay.id;
  update public.invoices set status = 'refunded' where payment_id = pay.id;
  if p_end_plan and pay.user_id is not null then
    update public.subscriptions
       set plan = 'free', status = 'canceled', provider = '', current_period_end = null, cancel_at_period_end = false,
           scheduled_plan = null, scheduled_interval = null, scheduled_period_end = null, canceled_at = now()
     where user_id = pay.user_id;
  end if;
  perform public.write_audit('payment.refund', 'user', coalesce(pay.user_id::text, ''),
    jsonb_build_object('payment', pay.id, 'amount', pay.amount, 'currency', pay.currency, 'end_plan', p_end_plan, 'note', p_note));
end;
$$;
revoke all on function public.admin_mark_refunded(uuid, boolean, text) from public, anon;
grant execute on function public.admin_mark_refunded(uuid, boolean, text) to authenticated;
