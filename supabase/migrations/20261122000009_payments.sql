-- =====================================================================
-- Phase 10 — Subscriptions and payments
--
--   * Two gateways: Safepay (Pakistan, PKR) and Stripe (international, USD).
--   * A payment only counts after the SERVER has verified it with the gateway
--     (webhook signature + a direct API check). Nothing from the browser is trusted.
--   * All billing writes go through the functions below, which only the
--     service role (server) may call. Users can only READ their own billing rows.
--   * Duplicate webhooks / repeated return visits can't apply a payment twice
--     (unique provider ids + row locks).
--   * No card details are ever stored: the gateways keep them.
--   * No AI credits and no AI daily limits: AI access depends only on the plan.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. AI: remove the daily limit completely
-- ---------------------------------------------------------------------
drop function if exists public.ai_daily_limit(text);
alter table public.plans drop column if exists ai_daily_limit;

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
  insert into public.ai_usage (user_id, feature) values (uid, p_feature) returning id into usage_id;
  return usage_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Plans: separate PKR prices (for Safepay). Price columns = price per month.
-- ---------------------------------------------------------------------
alter table public.plans
  add column price_pkr_monthly numeric(12, 2) not null default 0 check (price_pkr_monthly >= 0),
  add column price_pkr_yearly  numeric(12, 2) not null default 0 check (price_pkr_yearly >= 0);
update public.plans set price_pkr_monthly = 1999, price_pkr_yearly = 1499 where id = 'premium';
update public.plans set price_pkr_monthly = 3999, price_pkr_yearly = 2999 where id = 'pro';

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
  if old.id = 'free' and (new.price_monthly <> 0 or new.price_yearly <> 0 or new.price_pkr_monthly <> 0 or new.price_pkr_yearly <> 0) then
    raise exception 'free_plan_must_be_free' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

/** What the signed-in user's plan allows. */
create or replace function public.my_access()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'plan', p.id, 'plan_name', p.name, 'tier', p.tier,
    'resume_limit', p.resume_limit, 'pdf_monthly_limit', p.pdf_monthly_limit,
    'account_status', coalesce((select account_status from public.profiles where id = auth.uid()), 'active'),
    'role', public.admin_role(auth.uid()))
  from public.plans p where p.id = public.effective_plan(auth.uid())
$$;

-- ---------------------------------------------------------------------
-- 3. Billing settings (seller details on invoices, reminders, grace period)
-- ---------------------------------------------------------------------
alter table public.platform_settings
  add column business_name        text not null default 'ResumeNest' check (char_length(business_name) between 1 and 120),
  add column business_address     text not null default '' check (char_length(business_address) <= 300),
  add column business_tax_id      text not null default '' check (char_length(business_tax_id) <= 60),
  add column invoice_footer       text not null default 'Thank you for your business.' check (char_length(invoice_footer) <= 300),
  add column usd_pkr_rate         numeric(10, 2) not null default 280 check (usd_pkr_rate > 0),
  add column renewal_reminder_days integer not null default 7 check (renewal_reminder_days between 0 and 60),
  add column past_due_grace_days  integer not null default 3 check (past_due_grace_days between 0 and 30);

-- New activity types for billing
alter table public.user_activity drop constraint user_activity_activity_type_check;
alter table public.user_activity add constraint user_activity_activity_type_check check (activity_type in (
  'account_created', 'signed_in', 'email_verified', 'profile_updated', 'avatar_updated',
  'email_change_requested', 'password_changed', 'preferences_updated',
  'onboarding_completed', 'template_saved', 'template_removed', 'template_selected', 'data_exported',
  'resume_created', 'resume_updated', 'resume_deleted',
  'payment', 'payment_failed', 'subscription_canceled', 'subscription_resumed'));

-- ---------------------------------------------------------------------
-- 4. Subscriptions: billing period, gateway, cancellation, scheduled change
-- ---------------------------------------------------------------------
alter table public.subscriptions drop constraint if exists subscriptions_status_check;
alter table public.subscriptions add constraint subscriptions_status_check
  check (status in ('active', 'trialing', 'past_due', 'canceled', 'expired'));
alter table public.subscriptions
  add column provider                text not null default '' check (provider in ('', 'manual', 'stripe', 'safepay')),
  add column current_period_start    timestamptz,
  add column cancel_at_period_end    boolean not null default false,
  add column scheduled_plan          text references public.plans (id) on update cascade on delete set null,
  add column scheduled_interval      text check (scheduled_interval is null or scheduled_interval in ('monthly', 'yearly')),
  add column scheduled_period_end    timestamptz,
  add column last_payment_failed_at  timestamptz,
  add column payment_failure_message text check (payment_failure_message is null or char_length(payment_failure_message) <= 300);
create index subscriptions_provider_sub_idx on public.subscriptions (provider_subscription_id) where provider_subscription_id is not null;

/**
 * The plan that counts right now:
 *   * active/trialing until the paid period ends (no end date = manual/free = open-ended),
 *   * past_due keeps access for the grace period while the gateway retries,
 *   * a scheduled plan (paid downgrade) takes over when the current period ends,
 *   * anything else = 'free'.
 */
create or replace function public.effective_plan(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.id from public.plans p
      where p.is_active and p.id = (
        select case
          when s.status in ('active', 'trialing') and (s.current_period_end is null or s.current_period_end > now()) then s.plan
          when s.status = 'past_due' and s.current_period_end + make_interval(days => st.past_due_grace_days) > now() then s.plan
          when s.scheduled_plan is not null and s.current_period_end <= now() and s.scheduled_period_end > now() then s.scheduled_plan
        end
          from public.subscriptions s cross join public.platform_settings st
         where s.user_id = p_user and st.id = 1)),
    'free')
$$;
revoke all on function public.effective_plan(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Checkouts, webhook events, payments, invoices
-- ---------------------------------------------------------------------
create table public.checkout_sessions (
  id                        uuid primary key default gen_random_uuid(),
  user_id                   uuid not null references auth.users (id) on delete cascade,
  plan                      text not null references public.plans (id) on update cascade,
  billing_interval          text not null check (billing_interval in ('monthly', 'yearly')),
  kind                      text not null check (kind in ('new', 'renewal', 'upgrade', 'downgrade')),
  provider                  text not null check (provider in ('stripe', 'safepay')),
  amount                    numeric(12, 2) not null check (amount > 0),
  currency                  text not null check (currency ~ '^[A-Z]{3}$'),
  status                    text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'canceled', 'expired')),
  provider_ref              text unique,
  provider_subscription_id  text,
  failure_reason            text check (failure_reason is null or char_length(failure_reason) <= 300),
  created_at                timestamptz not null default now(),
  expires_at                timestamptz not null default now() + interval '2 hours',
  completed_at              timestamptz
);
create index checkout_sessions_user_idx on public.checkout_sessions (user_id, created_at desc);

-- One row per gateway event id, so a repeated webhook is recognised and skipped.
create table public.payment_events (
  id           bigint generated always as identity primary key,
  provider     text not null check (provider in ('stripe', 'safepay')),
  event_id     text not null check (char_length(event_id) between 1 and 200),
  event_type   text not null default '' check (char_length(event_type) <= 100),
  result       text not null default 'received' check (char_length(result) <= 300),
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, event_id)
);

alter table public.payments
  add column checkout_id      uuid references public.checkout_sessions (id) on delete set null,
  add column billing_interval text check (billing_interval is null or billing_interval in ('monthly', 'yearly')),
  add column period_start     timestamptz,
  add column period_end       timestamptz,
  add column amount_usd       numeric(12, 2);
alter table public.payments drop constraint if exists payments_provider_check;
alter table public.payments add constraint payments_provider_check check (provider in ('', 'manual', 'stripe', 'safepay'));
create unique index payments_checkout_paid_idx on public.payments (checkout_id) where status = 'succeeded';

create sequence public.invoice_number_seq;
create table public.invoices (
  id              uuid primary key default gen_random_uuid(),
  number          text not null unique,
  user_id         uuid references auth.users (id) on delete set null,
  payment_id      uuid not null unique references public.payments (id) on delete restrict,
  plan            text,
  plan_name       text not null,
  billing_interval text not null check (billing_interval in ('monthly', 'yearly')),
  period_start    timestamptz not null,
  period_end      timestamptz not null,
  amount          numeric(12, 2) not null check (amount >= 0),
  currency        text not null check (currency ~ '^[A-Z]{3}$'),
  status          text not null default 'paid' check (status in ('paid', 'refunded')),
  provider        text not null,
  customer_name   text not null default '',
  customer_email  text not null default '',
  seller          jsonb not null default '{}'::jsonb,
  issued_at       timestamptz not null default now()
);
create index invoices_user_idx on public.invoices (user_id, issued_at desc);

-- RLS: users read their own; admins read all; nobody writes except the server functions.
alter table public.checkout_sessions enable row level security;
alter table public.payment_events enable row level security;
alter table public.invoices enable row level security;
revoke all on public.checkout_sessions, public.payment_events, public.invoices from anon, authenticated;
revoke all on sequence public.invoice_number_seq from anon, authenticated;
grant select on public.checkout_sessions, public.invoices to authenticated;
create policy "Users can see their own checkouts" on public.checkout_sessions for select to authenticated using (user_id = (select auth.uid()));
create policy "Admins can see checkouts" on public.checkout_sessions for select to authenticated using (public.is_admin('support'));
create policy "Users can see their own invoices" on public.invoices for select to authenticated using (user_id = (select auth.uid()));
create policy "Admins can see invoices" on public.invoices for select to authenticated using (public.is_admin('support'));
-- payment_events: no policies → only the service role can touch it.

-- ---------------------------------------------------------------------
-- 6. Billing functions (service role only — called by the server)
-- ---------------------------------------------------------------------

/** Monthly-equivalent price of a plan in USD (to compare plans). */
create or replace function public.plan_monthly_usd(p_plan text, p_interval text)
returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce((select case when p_interval = 'yearly' then price_yearly else price_monthly end from public.plans where id = p_plan), 0)
$$;

/** Amount charged for one period, in the gateway's currency. */
create or replace function public.plan_charge(p_plan text, p_interval text, p_currency text)
returns numeric language sql stable security definer set search_path = '' as $$
  select case
    when p_currency = 'PKR' then case when p_interval = 'yearly' then price_pkr_yearly * 12 else price_pkr_monthly end
    else case when p_interval = 'yearly' then price_yearly * 12 else price_monthly end
  end
  from public.plans where id = p_plan
$$;

/**
 * Start a checkout. The price is always taken from the plans table — never from the browser.
 * kind:
 *   new       — no paid plan running: starts now
 *   renewal   — same plan & interval: extends the current period
 *   upgrade   — more expensive: starts now (unused days of the old plan are converted to bonus days)
 *   downgrade — cheaper or switching interval: starts when the current period ends
 */
create or replace function public.billing_create_checkout(p_user uuid, p_plan text, p_interval text, p_provider text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  pl public.plans;
  sub public.subscriptions;
  cur text;
  currency text := case when p_provider = 'safepay' then 'PKR' else 'USD' end;
  amount numeric;
  kind text := 'new';
  co_row public.checkout_sessions;
begin
  if p_interval not in ('monthly', 'yearly') then raise exception 'invalid_interval' using errcode = '22023'; end if;
  if p_provider not in ('stripe', 'safepay') then raise exception 'invalid_provider' using errcode = '22023'; end if;
  select * into pl from public.plans where id = p_plan and is_active and is_public;
  if pl.id is null or pl.tier = 'free' then raise exception 'plan_not_found' using errcode = 'P0002'; end if;
  if (select account_status from public.profiles where id = p_user) = 'suspended' then raise exception 'account_suspended' using errcode = '42501'; end if;
  amount := public.plan_charge(p_plan, p_interval, currency);
  if amount is null or amount <= 0 then raise exception 'price_not_set' using errcode = 'P0001'; end if;

  perform pg_advisory_xact_lock(hashtext('billing:' || p_user::text));
  select * into sub from public.subscriptions where user_id = p_user;
  cur := public.effective_plan(p_user);
  if public.plan_tier(cur) <> 'free' and sub.current_period_end is not null and sub.current_period_end > now() and sub.provider in ('stripe', 'safepay') then
    if cur = p_plan and sub.billing_interval = p_interval then
      kind := 'renewal';
      -- Stripe renews by itself; a second Stripe subscription for the same plan would double-charge.
      if sub.provider = 'stripe' and not sub.cancel_at_period_end and sub.status <> 'past_due' then
        raise exception 'already_subscribed' using errcode = 'P0001';
      end if;
    elsif public.plan_monthly_usd(p_plan, p_interval) > public.plan_monthly_usd(cur, sub.billing_interval) then
      kind := 'upgrade';
    else
      kind := 'downgrade';
    end if;
  end if;
  -- Old unfinished checkouts are closed so only one is open at a time.
  update public.checkout_sessions set status = 'canceled' where user_id = p_user and status = 'pending';
  insert into public.checkout_sessions (user_id, plan, billing_interval, kind, provider, amount, currency)
  values (p_user, p_plan, p_interval, kind, p_provider, amount, currency) returning * into co_row;
  return jsonb_build_object('id', co_row.id, 'plan', pl.id, 'plan_name', pl.name, 'interval', p_interval, 'kind', kind,
    'amount', amount, 'currency', currency, 'starts_at', case when kind in ('renewal', 'downgrade') then sub.current_period_end else now() end,
    'provider_customer_id', sub.provider_customer_id, 'current_provider', sub.provider, 'current_provider_subscription_id', sub.provider_subscription_id);
end;
$$;

/** Remember the gateway's id for a checkout (tracker / Stripe session id). */
create or replace function public.billing_attach_ref(p_checkout uuid, p_ref text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.checkout_sessions set provider_ref = p_ref where id = p_checkout and status = 'pending' and provider_ref is null;
  if not found then raise exception 'checkout_not_pending' using errcode = 'P0001'; end if;
end;
$$;

/** Record a gateway event id. Returns false if it was already processed (duplicate webhook). */
create or replace function public.billing_claim_event(p_provider text, p_event_id text, p_type text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  insert into public.payment_events (provider, event_id, event_type) values (p_provider, p_event_id, left(coalesce(p_type, ''), 100))
  on conflict (provider, event_id) do nothing;
  if found then return true; end if;
  -- Already seen. Allow a retry only if the earlier attempt didn't finish (crash mid-way).
  return exists (select 1 from public.payment_events where provider = p_provider and event_id = p_event_id and processed_at is null
                   and received_at < now() - interval '2 minutes');
end;
$$;

/** Processing failed: forget the claim so the gateway's retry is processed (not skipped as a duplicate). */
create or replace function public.billing_release_event(p_provider text, p_event_id text)
returns void language sql security definer set search_path = '' as $$
  delete from public.payment_events where provider = p_provider and event_id = p_event_id and processed_at is null
$$;

create or replace function public.billing_finish_event(p_provider text, p_event_id text, p_result text)
returns void language sql security definer set search_path = '' as $$
  update public.payment_events set processed_at = now(), result = left(coalesce(p_result, 'ok'), 300)
   where provider = p_provider and event_id = p_event_id
$$;

/**
 * Apply a VERIFIED successful payment. Idempotent: the same gateway payment id is applied once.
 * p_period_end: the gateway's period end (Stripe); null = calculate (Safepay, prepaid periods).
 * Returns { status: applied | duplicate, invoice_number, previous_provider_subscription_id }.
 */
create or replace function public.billing_apply_payment(
  p_checkout uuid, p_payment_ref text, p_amount numeric, p_currency text,
  p_period_end timestamptz default null, p_provider_subscription_id text default null, p_provider_customer_id text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  co public.checkout_sessions;
  sub public.subscriptions;
  pl public.plans;
  st public.platform_settings;
  len interval;
  starts timestamptz;
  ends timestamptz;
  bonus interval := interval '0';
  scheduled boolean := false;
  pay_id uuid;
  inv_number text;
  prev_sub text;
  existing uuid;
  cust_name text;
  cust_email text;
begin
  if p_payment_ref is null or p_payment_ref = '' then raise exception 'missing_payment_ref' using errcode = '22023'; end if;
  select * into co from public.checkout_sessions where id = p_checkout for update;
  if co.id is null then raise exception 'checkout_not_found' using errcode = 'P0002'; end if;

  select id into existing from public.payments where provider_payment_id = p_payment_ref;
  if existing is not null then
    return jsonb_build_object('status', 'duplicate', 'invoice_number', (select number from public.invoices where payment_id = existing));
  end if;
  -- The amount actually paid must match what we asked for.
  if round(p_amount, 2) <> round(co.amount, 2) or upper(p_currency) <> co.currency then
    raise exception 'amount_mismatch' using errcode = 'P0001';
  end if;
  -- A paid checkout is never applied twice (e.g. Stripe renewals reuse a checkout only through new invoice refs).
  if co.status = 'paid' and co.kind <> 'renewal' and co.provider <> 'stripe' then
    raise exception 'checkout_already_paid' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtext('billing:' || co.user_id::text));
  select * into sub from public.subscriptions where user_id = co.user_id for update;
  select * into pl from public.plans where id = co.plan;
  select * into st from public.platform_settings where id = 1;
  len := case when co.billing_interval = 'yearly' then interval '1 year' else interval '1 month' end;

  if co.status = 'paid' and sub.provider_subscription_id is distinct from p_provider_subscription_id then
    -- A renewal of a Stripe subscription that is no longer the customer's current one: never let it change the plan.
    raise exception 'stale_subscription' using errcode = 'P0001';
  end if;
  if co.status = 'paid' then
    -- Stripe automatic renewal of an existing subscription: extend from the gateway's period.
    starts := coalesce(sub.current_period_end, now());
    if starts < now() then starts := now(); end if;
  elsif co.kind = 'renewal' then
    starts := greatest(coalesce(sub.current_period_end, now()), now());
  elsif co.kind = 'downgrade' then
    starts := greatest(coalesce(sub.current_period_end, now()), now());
    scheduled := starts > now() + interval '1 minute';
  else
    starts := now();
    if co.kind = 'upgrade' and p_period_end is null and sub.current_period_end > now()
       and public.plan_monthly_usd(co.plan, co.billing_interval) > 0 then
      -- Unused value of the old plan becomes extra days on the new one.
      bonus := (sub.current_period_end - now()) * (public.plan_monthly_usd(sub.plan, sub.billing_interval) / public.plan_monthly_usd(co.plan, co.billing_interval));
    end if;
  end if;
  ends := coalesce(p_period_end, starts + len + bonus);
  -- An older Stripe subscription that the server must stop (now for upgrades, at period end for scheduled downgrades).
  prev_sub := case when sub.provider = 'stripe' and sub.provider_subscription_id is not null
                    and sub.provider_subscription_id is distinct from p_provider_subscription_id
                    and co.kind in ('upgrade', 'new', 'downgrade') then sub.provider_subscription_id end;

  insert into public.payments (user_id, plan, amount, currency, status, provider, provider_payment_id, checkout_id, billing_interval, period_start, period_end, amount_usd)
  values (co.user_id, co.plan, p_amount, co.currency, 'succeeded', co.provider, p_payment_ref,
          case when co.status = 'paid' then null else co.id end, co.billing_interval, starts, ends,
          case when co.currency = 'USD' then p_amount else round(p_amount / st.usd_pkr_rate, 2) end)
  returning id into pay_id;

  update public.checkout_sessions set status = 'paid', completed_at = coalesce(completed_at, now()),
         provider_subscription_id = coalesce(p_provider_subscription_id, provider_subscription_id)
   where id = co.id;

  if scheduled then
    update public.subscriptions set scheduled_plan = co.plan, scheduled_interval = co.billing_interval, scheduled_period_end = ends,
           cancel_at_period_end = true
     where user_id = co.user_id;
  else
    update public.subscriptions set
      plan = co.plan, status = 'active', billing_interval = co.billing_interval,
      current_period_start = starts, current_period_end = ends,
      provider = co.provider,
      provider_subscription_id = case when co.provider = 'stripe' then coalesce(p_provider_subscription_id, provider_subscription_id) else null end,
      provider_customer_id = coalesce(p_provider_customer_id, provider_customer_id),
      cancel_at_period_end = false, canceled_at = null,
      scheduled_plan = null, scheduled_interval = null, scheduled_period_end = null,
      last_payment_failed_at = null, payment_failure_message = null
     where user_id = co.user_id;
  end if;

  select p.full_name, u.email::text into cust_name, cust_email
    from auth.users u left join public.profiles p on p.id = u.id where u.id = co.user_id;
  inv_number := 'INV-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.invoice_number_seq')::text, 6, '0');
  insert into public.invoices (number, user_id, payment_id, plan, plan_name, billing_interval, period_start, period_end, amount, currency, provider, customer_name, customer_email, seller)
  values (inv_number, co.user_id, pay_id, co.plan, pl.name, co.billing_interval, starts, ends, p_amount, co.currency, co.provider,
          coalesce(cust_name, ''), coalesce(cust_email, ''),
          jsonb_build_object('name', st.business_name, 'address', st.business_address, 'tax_id', st.business_tax_id,
                             'email', st.support_email, 'footer', st.invoice_footer, 'app', st.app_name));
  insert into public.user_activity (user_id, activity_type, description)
  values (co.user_id, 'payment', format('Paid %s %s for %s (%s). Invoice %s.', co.currency, p_amount, pl.name, co.billing_interval, inv_number));
  return jsonb_build_object('status', 'applied', 'invoice_number', inv_number, 'scheduled', scheduled,
                            'period_end', ends,
                            'stripe_cancel_now', case when not scheduled then prev_sub end,
                            'stripe_cancel_at_period_end', case when scheduled then prev_sub end);
end;
$$;

/** A Stripe renewal: find the checkout that created this Stripe subscription. */
create or replace function public.billing_checkout_for_subscription(p_provider_subscription_id text)
returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.checkout_sessions
   where provider = 'stripe' and provider_subscription_id = p_provider_subscription_id and status = 'paid'
   order by created_at limit 1
$$;

/** Record a failed payment (idempotent per gateway reference). Renewals of the active plan become past_due. */
create or replace function public.billing_record_failure(p_checkout uuid, p_payment_ref text, p_reason text, p_provider_subscription_id text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  co public.checkout_sessions;
  st public.platform_settings;
begin
  select * into co from public.checkout_sessions where id = p_checkout;
  if co.id is null then raise exception 'checkout_not_found' using errcode = 'P0002'; end if;
  select * into st from public.platform_settings where id = 1;
  insert into public.payments (user_id, plan, amount, currency, status, provider, provider_payment_id, checkout_id, billing_interval, failure_reason, amount_usd)
  values (co.user_id, co.plan, co.amount, co.currency, 'failed', co.provider, p_payment_ref, co.id, co.billing_interval, left(coalesce(p_reason, 'Payment failed'), 300),
          case when co.currency = 'USD' then co.amount else round(co.amount / st.usd_pkr_rate, 2) end)
  on conflict (provider_payment_id) do nothing;
  if not found then return; end if;
  if co.status = 'pending' then
    update public.checkout_sessions set status = 'failed', failure_reason = left(coalesce(p_reason, 'Payment failed'), 300), completed_at = now() where id = co.id;
  end if;
  -- A failed automatic renewal of the current Stripe subscription: keep access during the grace period.
  update public.subscriptions set status = 'past_due', last_payment_failed_at = now(), payment_failure_message = left(coalesce(p_reason, 'Payment failed'), 300)
   where user_id = co.user_id and p_provider_subscription_id is not null and provider_subscription_id = p_provider_subscription_id;
  insert into public.user_activity (user_id, activity_type, description)
  values (co.user_id, 'payment_failed', format('A payment of %s %s failed: %s', co.currency, co.amount, left(coalesce(p_reason, 'Payment failed'), 120)));
end;
$$;

/** Mark a checkout as abandoned/canceled by the customer. */
create or replace function public.billing_cancel_checkout(p_checkout uuid, p_user uuid)
returns void language sql security definer set search_path = '' as $$
  update public.checkout_sessions set status = 'canceled', completed_at = now()
   where id = p_checkout and user_id = p_user and status = 'pending'
$$;

/** Turn auto-renewal off (cancel at period end) or back on. */
create or replace function public.billing_set_cancel(p_user uuid, p_cancel boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not p_cancel and exists (select 1 from public.subscriptions where user_id = p_user and scheduled_plan is not null) then
    raise exception 'scheduled_change' using errcode = 'P0001';
  end if;
  -- (A prepaid scheduled plan is never removed here: the customer already paid for it.)
  update public.subscriptions
     set cancel_at_period_end = p_cancel,
         canceled_at = case when p_cancel then now() else null end
   where user_id = p_user and provider in ('stripe', 'safepay') and current_period_end > now();
  if not found then raise exception 'no_active_subscription' using errcode = 'P0002'; end if;
  insert into public.user_activity (user_id, activity_type, description)
  values (p_user, case when p_cancel then 'subscription_canceled' else 'subscription_resumed' end,
          case when p_cancel then 'Turned off renewal. The plan stays active until the end of the paid period.' else 'Turned renewal back on.' end);
end;
$$;

/** Stripe downgrade / renewal of a non-Stripe plan: the new Stripe subscription starts billing when the current period ends. */
create or replace function public.billing_mark_scheduled(p_checkout uuid, p_provider_subscription_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  co public.checkout_sessions;
begin
  select * into co from public.checkout_sessions where id = p_checkout for update;
  if co.id is null or co.kind not in ('downgrade', 'renewal') then raise exception 'checkout_not_found' using errcode = 'P0002'; end if;
  update public.checkout_sessions set provider_subscription_id = p_provider_subscription_id where id = co.id;
  update public.subscriptions set scheduled_plan = co.plan, scheduled_interval = co.billing_interval, scheduled_period_end = null,
         cancel_at_period_end = true
   where user_id = co.user_id;
end;
$$;

/** Stripe subscription id → checkout, for any checkout (also unpaid scheduled ones). */
create or replace function public.billing_checkout_by_subscription(p_provider_subscription_id text)
returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.checkout_sessions where provider = 'stripe' and provider_subscription_id = p_provider_subscription_id
   order by created_at limit 1
$$;

/** Stripe told us a subscription ended (canceled or unpaid). */
create or replace function public.billing_subscription_ended(p_provider_subscription_id text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.subscriptions
     set status = case when current_period_end > now() and status <> 'past_due' then status else 'expired' end,
         cancel_at_period_end = true, canceled_at = coalesce(canceled_at, now())
   where provider = 'stripe' and provider_subscription_id = p_provider_subscription_id;
end;
$$;

/** Stripe told us cancel_at_period_end changed (e.g. from Stripe's customer portal). */
create or replace function public.billing_sync_cancel_flag(p_provider_subscription_id text, p_cancel boolean)
returns void language sql security definer set search_path = '' as $$
  update public.subscriptions set cancel_at_period_end = p_cancel, canceled_at = case when p_cancel then coalesce(canceled_at, now()) else null end
   where provider = 'stripe' and provider_subscription_id = p_provider_subscription_id
$$;

/**
 * Housekeeping (run daily by /api/cron/billing):
 *   * ended periods: switch to a paid scheduled plan, otherwise mark expired (→ Free),
 *   * open checkouts older than their expiry are closed.
 */
create or replace function public.billing_expire_due()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  switched integer;
  expired integer;
  closed integer;
  grace integer := (select past_due_grace_days from public.platform_settings where id = 1);
begin
  update public.subscriptions s
     set plan = s.scheduled_plan, billing_interval = s.scheduled_interval, status = 'active',
         current_period_start = s.current_period_end, current_period_end = s.scheduled_period_end,
         provider_subscription_id = null, cancel_at_period_end = false, canceled_at = null,
         scheduled_plan = null, scheduled_interval = null, scheduled_period_end = null
   where s.scheduled_plan is not null and s.current_period_end <= now() and s.scheduled_period_end > now();
  get diagnostics switched = row_count;
  update public.subscriptions s set status = 'expired'
   where s.plan <> 'free' and s.current_period_end is not null
     and ((s.status in ('active', 'trialing') and s.current_period_end <= now())
       or (s.status = 'past_due' and s.current_period_end + make_interval(days => grace) <= now()));
  get diagnostics expired = row_count;
  update public.checkout_sessions set status = 'expired' where status = 'pending' and expires_at < now();
  get diagnostics closed = row_count;
  return jsonb_build_object('switched', switched, 'expired', expired, 'checkouts_closed', closed);
end;
$$;

/** Billing summary for the signed-in user (dashboard). */
create or replace function public.my_billing()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'effective_plan', public.effective_plan(auth.uid()),
    'subscription', (select jsonb_build_object(
        'plan', s.plan, 'status', s.status, 'billing_interval', s.billing_interval, 'provider', s.provider,
        'current_period_start', s.current_period_start, 'current_period_end', s.current_period_end,
        'cancel_at_period_end', s.cancel_at_period_end, 'scheduled_plan', s.scheduled_plan,
        'scheduled_interval', s.scheduled_interval, 'scheduled_period_end', s.scheduled_period_end,
        'last_payment_failed_at', s.last_payment_failed_at, 'payment_failure_message', s.payment_failure_message)
      from public.subscriptions s where s.user_id = auth.uid()),
    'usage', jsonb_build_object(
      'resumes', (select count(*) from public.resumes where user_id = auth.uid()),
      'cover_letters', (select count(*) from public.cover_letters where user_id = auth.uid()),
      'pdf_downloads_month', (select count(*) from public.pdf_downloads where user_id = auth.uid() and created_at >= date_trunc('month', now())),
      'ai_requests_month', (select count(*) from public.ai_usage where user_id = auth.uid() and status = 'completed' and created_at >= date_trunc('month', now()))),
    'reminder_days', (select renewal_reminder_days from public.platform_settings where id = 1),
    'grace_days', (select past_due_grace_days from public.platform_settings where id = 1))
$$;
revoke all on function public.my_billing() from public, anon;
grant execute on function public.my_billing() to authenticated;

-- Server-only functions: no direct access for users.
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'plan_monthly_usd(text, text)', 'plan_charge(text, text, text)',
    'billing_create_checkout(uuid, text, text, text)', 'billing_attach_ref(uuid, text)',
    'billing_claim_event(text, text, text)', 'billing_finish_event(text, text, text)', 'billing_release_event(text, text)',
    'billing_apply_payment(uuid, text, numeric, text, timestamptz, text, text)',
    'billing_checkout_for_subscription(text)', 'billing_record_failure(uuid, text, text, text)',
    'billing_cancel_checkout(uuid, uuid)', 'billing_set_cancel(uuid, boolean)',
    'billing_mark_scheduled(uuid, text)', 'billing_checkout_by_subscription(text)',
    'billing_subscription_ended(text)', 'billing_sync_cancel_flag(text, boolean)', 'billing_expire_due()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', fn);
    execute format('grant execute on function public.%s to service_role', fn);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 7. Admin functions updated for PKR prices, billing settings and new statuses
-- ---------------------------------------------------------------------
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
  insert into public.plans as t (id, name, tagline, tier, price_monthly, price_yearly, price_pkr_monthly, price_pkr_yearly, currency, features, resume_limit, pdf_monthly_limit, is_public, is_active, highlighted, badge, sort_order)
  values (
    plan_id, p_plan ->> 'name', coalesce(p_plan ->> 'tagline', ''), p_plan ->> 'tier',
    coalesce((p_plan ->> 'price_monthly')::numeric, 0), coalesce((p_plan ->> 'price_yearly')::numeric, 0),
    coalesce((p_plan ->> 'price_pkr_monthly')::numeric, 0), coalesce((p_plan ->> 'price_pkr_yearly')::numeric, 0),
    coalesce(nullif(p_plan ->> 'currency', ''), 'USD'), coalesce(p_plan -> 'features', '[]'::jsonb),
    (p_plan ->> 'resume_limit')::integer, (p_plan ->> 'pdf_monthly_limit')::integer,
    coalesce((p_plan ->> 'is_public')::boolean, true), coalesce((p_plan ->> 'is_active')::boolean, true),
    coalesce((p_plan ->> 'highlighted')::boolean, false), coalesce(p_plan ->> 'badge', ''), coalesce((p_plan ->> 'sort_order')::integer, 0))
  on conflict (id) do update set
    name = excluded.name, tagline = excluded.tagline, tier = excluded.tier,
    price_monthly = excluded.price_monthly, price_yearly = excluded.price_yearly,
    price_pkr_monthly = excluded.price_pkr_monthly, price_pkr_yearly = excluded.price_pkr_yearly, currency = excluded.currency,
    features = excluded.features, resume_limit = excluded.resume_limit, pdf_monthly_limit = excluded.pdf_monthly_limit,
    is_public = excluded.is_public, is_active = excluded.is_active,
    highlighted = excluded.highlighted, badge = excluded.badge, sort_order = excluded.sort_order;
  select to_jsonb(p) into after from public.plans p where p.id = plan_id;
  perform public.write_audit(case when before is null then 'plan.create' else 'plan.update' end, 'plan', plan_id,
    jsonb_build_object('before', before - 'created_at' - 'updated_at', 'after', after - 'created_at' - 'updated_at'));
  return plan_id;
end;
$$;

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
  if p_status not in ('active', 'trialing', 'past_due', 'canceled', 'expired') then raise exception 'invalid_status' using errcode = '22023'; end if;
  if p_interval not in ('monthly', 'yearly') then raise exception 'invalid_interval' using errcode = '22023'; end if;
  select to_jsonb(s) into before from public.subscriptions s where s.user_id = p_user;
  if before is null then raise exception 'user_not_found' using errcode = 'P0002'; end if;
  update public.subscriptions
     set plan = p_plan, status = p_status, billing_interval = p_interval, current_period_end = p_period_end,
         current_period_start = case when p_period_end is null then null else coalesce(current_period_start, now()) end,
         -- A hand-made change is not managed by a gateway (no automatic renewal is touched here).
         provider = case when p_plan = 'free' then '' else 'manual' end,
         cancel_at_period_end = false, scheduled_plan = null, scheduled_interval = null, scheduled_period_end = null,
         canceled_at = case when p_status in ('canceled', 'expired') then coalesce(canceled_at, now()) else null end
   where user_id = p_user;
  perform public.write_audit('subscription.update', 'user', p_user::text,
    jsonb_build_object('from', jsonb_build_object('plan', before ->> 'plan', 'status', before ->> 'status', 'billing_interval', before ->> 'billing_interval', 'provider', before ->> 'provider'),
                       'to', jsonb_build_object('plan', p_plan, 'status', p_status, 'billing_interval', p_interval)));
end;
$$;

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
    business_name = coalesce(p_settings ->> 'business_name', business_name),
    business_address = coalesce(p_settings ->> 'business_address', business_address),
    business_tax_id = coalesce(p_settings ->> 'business_tax_id', business_tax_id),
    invoice_footer = coalesce(p_settings ->> 'invoice_footer', invoice_footer),
    usd_pkr_rate = coalesce((p_settings ->> 'usd_pkr_rate')::numeric, usd_pkr_rate),
    renewal_reminder_days = coalesce((p_settings ->> 'renewal_reminder_days')::integer, renewal_reminder_days),
    past_due_grace_days = coalesce((p_settings ->> 'past_due_grace_days')::integer, past_due_grace_days),
    updated_at = now(), updated_by = auth.uid()
  where id = 1;
  select to_jsonb(s) into after from public.platform_settings s where id = 1;
  perform public.write_audit('settings.update', 'settings', 'platform', jsonb_build_object(
    'changed', (select coalesce(jsonb_object_agg(key, jsonb_build_object('from', before -> key, 'to', value)), '{}'::jsonb)
                  from jsonb_each(after) where key not in ('updated_at', 'updated_by') and before -> key is distinct from value)));
end;
$$;

/** Payments list for admins (with invoice number and gateway). */
drop function if exists public.admin_list_payments(text, integer, integer);
create or replace function public.admin_list_payments(p_status text default '', p_limit integer default 50, p_offset integer default 0)
returns table (id uuid, user_id uuid, email text, plan text, amount numeric, currency text, amount_usd numeric, status text, provider text,
               billing_interval text, invoice_number text, failure_reason text, created_at timestamptz, total_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin('support');
  return query
  select p.id, p.user_id, u.email::text, p.plan, p.amount, p.currency, p.amount_usd, p.status, p.provider, p.billing_interval,
         i.number, p.failure_reason, p.created_at, count(*) over ()
    from public.payments p left join auth.users u on u.id = p.user_id left join public.invoices i on i.payment_id = p.id
   where coalesce(p_status, '') = '' or p.status = p_status
   order by p.created_at desc
   limit least(greatest(coalesce(p_limit, 50), 1), 200) offset greatest(coalesce(p_offset, 0), 0);
end;
$$;
revoke all on function public.admin_list_payments(text, integer, integer) from public, anon;
grant execute on function public.admin_list_payments(text, integer, integer) to authenticated;

-- Revenue in reports: everything converted to USD (PKR payments use the rate saved with each payment).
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
           (public.effective_plan(s.user_id) = s.plan) as counts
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
    'revenue_total',        (select coalesce(sum(coalesce(amount_usd, amount)), 0) from public.payments where status = 'succeeded'),
    'revenue_30d',          (select coalesce(sum(coalesce(amount_usd, amount)), 0) from public.payments where status = 'succeeded' and created_at > now() - interval '30 days'),
    'resumes_total',        (select count(*) from public.resumes),
    'cover_letters_total',  (select count(*) from public.cover_letters),
    'ai_requests_30d',      (select count(*) from public.ai_usage where status = 'completed' and created_at > now() - interval '30 days'),
    'pdf_downloads_30d',    (select count(*) from public.pdf_downloads where created_at > now() - interval '30 days'),
    'payment_provider_connected', exists (select 1 from public.payments)
  ) into result;
  return result;
end;
$$;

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
      when 'revenue'   then (select coalesce(sum(coalesce(p.amount_usd, p.amount)), 0) from public.payments p where p.status = 'succeeded' and p.created_at::date = s.d)
      when 'ai'        then (select count(*)::numeric from public.ai_usage a where a.status = 'completed' and a.created_at::date = s.d)
      when 'downloads' then (select count(*)::numeric from public.pdf_downloads p where p.created_at::date = s.d)
      when 'resumes'   then (select count(*)::numeric from public.resumes r where r.created_at::date = s.d)
      else 0
    end
  from series s order by s.d;
end;
$$;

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
           from public.subscriptions s where s.plan = p.id and public.effective_plan(s.user_id) = p.id and p.tier <> 'free') as mrr,
        (select coalesce(sum(coalesce(pay.amount_usd, pay.amount)), 0) from public.payments pay where pay.plan = p.id and pay.status = 'succeeded') as revenue
      from public.plans p) x), '[]'::jsonb));
end;
$$;
