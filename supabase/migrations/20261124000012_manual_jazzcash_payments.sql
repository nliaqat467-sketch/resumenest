-- Manual payments (JazzCash/Easypaisa/bank): customers pay directly and send a screenshot on WhatsApp;
-- a super admin then switches their plan in Admin → Users. These details are shown publicly on checkout.
-- (Applied to the live project on 2026-11-24; the account details themselves are set from Admin → Settings.)
alter table public.platform_settings
  add column if not exists manual_payments_enabled boolean not null default false,
  add column if not exists manual_method text not null default 'JazzCash',
  add column if not exists manual_account_number text not null default '',
  add column if not exists manual_account_name text not null default '',
  add column if not exists manual_whatsapp text not null default '',
  add column if not exists manual_instructions text not null default '';

alter table public.platform_settings
  add constraint platform_settings_manual_lengths check (
    char_length(manual_method) <= 40 and char_length(manual_account_number) <= 40
    and char_length(manual_account_name) <= 80 and char_length(manual_whatsapp) <= 20
    and char_length(manual_instructions) <= 400);
-- admin_update_settings now also accepts the manual_* keys (see live function).
