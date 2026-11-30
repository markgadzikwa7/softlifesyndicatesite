-- =====================================================================
-- Build step 2: product catalogue (Module 1 v1.2) + sign-up / phone verification plumbing
-- Prices in ZAR cents incl. VAT.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tiers. base_entries_per_draw = Monthly Major entries (lean launch runs one
--    monthly draw; fortnightly entries 5/15/35 come back if fortnightly draws do).
-- ---------------------------------------------------------------------
insert into membership_tiers (code, name, price_monthly_cents, price_annual_cents, base_entries_per_draw, sort_order)
values ('essentials', 'Syndicate Member',  9900,  99000, 10, 1),
       ('plus',       'Gold VIP',         24900, 249000, 30, 2),
       ('black',      'Black Executive',  49900, 499000, 70, 3);

-- ---------------------------------------------------------------------
-- 2. Loyalty rules v1. Module 1: multiplier = MIN(2.0, 1 + 0.10 x (streak - 1)).
--    As additive bonus entries: bonus(s) = base x 0.10 x (s - 1), capped at base,
--    i.e. +1 / +3 / +7 per extra month, reaching 2.0x at month 11. All whole numbers.
-- ---------------------------------------------------------------------
insert into loyalty_rules (tier_id, version, min_streak_months, bonus_entries, effective_from)
select t.id, 1, s, (t.base_entries_per_draw * (s - 1)) / 10, '2026-11-30T00:00:00+02:00'
  from membership_tiers t cross join generate_series(2, 11) s;

-- ---------------------------------------------------------------------
-- 3. One-off passes (entries count for one Monthly Major only).
-- ---------------------------------------------------------------------
insert into pass_products (code, name, price_cents, access_days, bonus_entries)
values ('taster_14d',   'Taster',           12900, 14,  15),
       ('gold_14d',     'Gold Pass 14',     29900, 14,  50),
       ('vip_30d',      'VIP Drop',         59900, 30, 120),
       ('black_30d',    'Black Card Drop', 119900, 30, 300);

-- Catalogue and the published loyalty table are public (transparency for the draw rules).
create policy public_tiers   on membership_tiers for select using (active);
create policy public_passes  on pass_products    for select using (active);
create policy public_loyalty on loyalty_rules    for select using (true);

-- ---------------------------------------------------------------------
-- 4. Sign-up: the client signs in with Supabase Auth (email OTP / magic link), then
--    calls complete_profile() once. Consents are recorded with doc version, IP and UA.
-- ---------------------------------------------------------------------
create or replace function app.request_ip() returns inet language plpgsql stable as $$
declare h json := nullif(current_setting('request.headers', true), '')::json;
begin
  return nullif(trim(split_part(h ->> 'x-forwarded-for', ',', 1)), '')::inet;
exception when others then return null;
end $$;

create or replace function app.request_ua() returns text language plpgsql stable as $$
begin
  return left(nullif(current_setting('request.headers', true), '')::json ->> 'user-agent', 500);
exception when others then return null;
end $$;

create or replace function public.complete_profile(
  p_first_name    text,
  p_last_name     text,
  p_date_of_birth date,
  p_province      text,
  p_consents      jsonb,                 -- {"terms":true,"privacy":true,"giveaway_rules":true,"marketing_email":false,...}
  p_doc_version   text,
  p_city          text default null,
  p_referral_code text default null
) returns users
language plpgsql security definer set search_path = public, app as $$
declare
  v_uid uuid := auth.uid();
  a auth.users;
  v_ref uuid;
  v_phone text;
  u users;
  k text;
begin
  if v_uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if exists (select 1 from users where id = v_uid) then raise exception 'profile already exists'; end if;
  if not (coalesce((p_consents ->> 'terms')::boolean, false)
      and coalesce((p_consents ->> 'privacy')::boolean, false)
      and coalesce((p_consents ->> 'giveaway_rules')::boolean, false)) then
    raise exception 'terms, privacy notice and giveaway rules must be accepted' using errcode = '22023';
  end if;
  if coalesce(trim(p_first_name), '') = '' or coalesce(trim(p_last_name), '') = '' then
    raise exception 'name required' using errcode = '22023';
  end if;

  select * into a from auth.users where id = v_uid;
  if a.email is null then raise exception 'email required' using errcode = '22023'; end if;

  if p_referral_code is not null then
    select id into v_ref from users where referral_code = upper(trim(p_referral_code)) and deleted_at is null;
  end if;

  if a.phone_confirmed_at is not null and coalesce(a.phone, '') <> '' then
    v_phone := '+' || ltrim(a.phone, '+');
    if v_phone !~ '^\+27[0-9]{9}$' then v_phone := null; end if;
  end if;

  begin
    insert into users (id, email, first_name, last_name, date_of_birth, province, city, referred_by,
                       phone_e164, phone_verified_at)
    values (v_uid, a.email, trim(p_first_name), trim(p_last_name), p_date_of_birth, upper(p_province),
            nullif(trim(p_city), ''), v_ref, v_phone, case when v_phone is not null then a.phone_confirmed_at end)
    returning * into u;
  exception when check_violation then
    if sqlerrm like '%adult%' then raise exception 'you must be 18 or older to join' using errcode = '22023'; end if;
    if sqlerrm like '%province%' then raise exception 'unknown province' using errcode = '22023'; end if;
    raise;
  end;

  for k in select jsonb_object_keys(p_consents) loop
    insert into consents (user_id, purpose, granted, doc_version, ip_address, user_agent)
    values (v_uid, k, (p_consents ->> k)::boolean, p_doc_version, app.request_ip(), app.request_ua());
  end loop;

  return u;
end $$;

-- Optional consents can be changed any time (POPIA s11(2)(b) withdrawal). The required three
-- are not withdrawn here: withdrawing them is account closure, handled by support.
create or replace function public.set_consent(p_purpose text, p_granted boolean, p_doc_version text)
returns void language plpgsql security definer set search_path = public, app as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_purpose not in ('marketing_email','marketing_sms','marketing_whatsapp','winner_publicity','partner_lead_share') then
    raise exception 'consent % cannot be changed here', p_purpose using errcode = '22023';
  end if;
  insert into consents (user_id, purpose, granted, doc_version, ip_address, user_agent)
  values (auth.uid(), p_purpose, p_granted, p_doc_version, app.request_ip(), app.request_ua());
end $$;

-- Latest state of each consent, for the profile screen.
create or replace view my_consents with (security_invoker = true) as
select distinct on (purpose) purpose, granted, doc_version, created_at
  from consents where user_id = auth.uid()
 order by purpose, created_at desc;

-- ---------------------------------------------------------------------
-- 5. Keep users in step with auth.users: verified phone (draw eligibility) and email changes.
--    Supabase stores phones as digits without '+'. Only SA numbers (+27) are kept, so a
--    non-SA phone never makes someone draw-eligible.
-- ---------------------------------------------------------------------
create or replace function app.sync_auth_user() returns trigger
language plpgsql security definer set search_path = public, app as $$
declare v_phone text;
begin
  if new.phone_confirmed_at is not null and coalesce(new.phone, '') <> ''
     and (new.phone is distinct from old.phone or new.phone_confirmed_at is distinct from old.phone_confirmed_at) then
    v_phone := '+' || ltrim(new.phone, '+');
    if v_phone ~ '^\+27[0-9]{9}$' then
      begin
        update users set phone_e164 = v_phone, phone_verified_at = new.phone_confirmed_at where id = new.id;
      exception when unique_violation then
        insert into admin_audit_log (actor_id, action, entity, entity_id, after)
        values (null, 'phone_conflict', 'users', new.id::text, jsonb_build_object('phone_last4', right(v_phone, 4)));
      end;
    end if;
  end if;
  if new.email is distinct from old.email and new.email is not null then
    update users set email = new.email where id = new.id;
  end if;
  return new;
end $$;

create trigger on_auth_user_updated after update on auth.users
  for each row execute function app.sync_auth_user();

-- ---------------------------------------------------------------------
-- 6. Grants. Only signed-in users may call the RPCs; nothing in app is callable directly.
-- ---------------------------------------------------------------------
revoke all on function public.complete_profile(text, text, date, text, jsonb, text, text, text) from public, anon;
revoke all on function public.set_consent(text, boolean, text) from public, anon;
revoke all on function public.claim_offer_code(uuid) from public, anon;
grant execute on function public.complete_profile(text, text, date, text, jsonb, text, text, text) to authenticated;
grant execute on function public.set_consent(text, boolean, text) to authenticated;
revoke all on all functions in schema app from public;
grant execute on function app.has_portal_access(uuid) to authenticated;
-- Server-side jobs (billing scheduler, freeze/draw) run as service_role, which is not a superuser.
grant usage on schema app to service_role;
grant execute on all functions in schema app to service_role;
