-- End-to-end test: sign-up -> phone verify -> billing -> passes -> free entry -> freeze -> draw.
-- Run against a THROWAWAY local database only (see scripts/test-db.sh). Never against Supabase.
\set ON_ERROR_STOP on
set client_min_messages = warning;

-- six members + one excluded staff member + one unverified phone
insert into auth.users (id, email, phone, phone_confirmed_at) values
  ('00000000-0000-0000-0000-000000000001', 'a@test.co.za', null, null),
  ('00000000-0000-0000-0000-000000000002', 'b@test.co.za', null, null),
  ('00000000-0000-0000-0000-000000000003', 'c@test.co.za', null, null),
  ('00000000-0000-0000-0000-000000000004', 'd@test.co.za', null, null),
  ('00000000-0000-0000-0000-000000000005', 'e@test.co.za', null, null),
  ('00000000-0000-0000-0000-000000000006', 'f@test.co.za', null, null),
  ('00000000-0000-0000-0000-000000000007', 'staff@test.co.za', null, null),
  ('00000000-0000-0000-0000-000000000008', 'nophone@test.co.za', null, null),
  ('00000000-0000-0000-0000-000000000009', 'kid@test.co.za', null, null);

create function pg_temp.as_user(u uuid) returns void language sql as $$ select set_config('request.jwt.claim.sub', u::text, false) $$;

-- sign-up through the real RPC
do $$
declare i int; c jsonb := '{"terms":true,"privacy":true,"giveaway_rules":true,"marketing_email":false}';
begin
  for i in 1..8 loop
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000' || i, false);
    perform complete_profile('Test' || i, 'Member', date '1995-05-05', 'gp', c, 'v0-draft', 'Joburg', null);
  end loop;
end $$;

-- negative sign-up cases
do $$ begin
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000009', false);
  begin
    perform complete_profile('Kid', 'Member', (current_date - interval '17 years')::date, 'WC', '{"terms":true,"privacy":true,"giveaway_rules":true}', 'v0', null, null);
    raise exception 'FAIL: under-18 accepted';
  exception when sqlstate '22023' then null; end;
  begin
    perform complete_profile('Kid', 'Member', date '1990-01-01', 'WC', '{"terms":true,"privacy":true}', 'v0', null, null);
    raise exception 'FAIL: missing giveaway_rules consent accepted';
  exception when sqlstate '22023' then null; end;
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
  begin
    perform complete_profile('Again', 'Member', date '1990-01-01', 'WC', '{"terms":true,"privacy":true,"giveaway_rules":true}', 'v0', null, null);
    raise exception 'FAIL: duplicate profile accepted';
  exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; end;
end $$;

-- phone verification via auth (users 1-7 SA numbers, user 8 unverified); a UK number is ignored
update auth.users set phone = '2782000000' || right(id::text, 1), phone_confirmed_at = now() - interval '40 days'
 where right(id::text, 1) between '1' and '7';
update auth.users set phone = '447700900123', phone_confirmed_at = now() where id = '00000000-0000-0000-0000-000000000009';
update users set is_excluded_person = true, excluded_reason = 'staff' where email = 'staff@test.co.za';

do $$ begin
  if (select count(*) from users where phone_verified_at is not null) <> 7 then raise exception 'FAIL: phone sync'; end if;
end $$;

-- giveaway (all in the past so it can be frozen and drawn now)
insert into giveaways (id, slug, title, prize_description, prize_value_cents, cadence, status, opens_at, closes_at, draw_at,
                       winners_count, reserves_count, rules_url, rules_sha256, loyalty_rule_version,
                       seed_commit_sha256, beacon_round)
values ('aaaaaaaa-0000-0000-0000-000000000001', 'test-major', 'Test Major', '6 months luxury gym', 1200000, 'monthly', 'open',
        now() - interval '20 days', now() - interval '2 days', now() - interval '1 day', 1, 3,
        'https://example.test/rules.pdf', repeat('0', 64), 1,
        encode(extensions.digest(decode('5eed' || repeat('ab', 30), 'hex'), 'sha256'), 'hex'), 1234567);

-- memberships with varying streaks: user1 essentials s7, user2 plus s1, user3 black s12, user4 essentials s1,
-- user7 (staff) black, user8 (no phone) plus. Each has a paid invoice covering closes_at.
do $$
declare r record; m uuid; inv uuid; k int;
begin
  for r in select * from (values (1,'essentials',7),(2,'plus',1),(3,'black',12),(4,'essentials',1),(7,'black',3),(8,'plus',2)) v(n,tier,streak) loop
    insert into memberships (user_id, tier_id, status)
    values (('00000000-0000-0000-0000-00000000000' || r.n)::uuid, (select id from membership_tiers where code = r.tier), 'pending_payment')
    returning id into m;
    -- pay r.streak consecutive monthly invoices ending with the one covering closes_at
    for k in reverse r.streak - 1 .. 0 loop
      insert into invoices (membership_id, period_start, period_end, amount_cents)
      values (m, date_trunc('day', now()) - interval '10 days' - (k || ' months')::interval,
                 date_trunc('day', now()) - interval '10 days' - ((k - 1) || ' months')::interval, 9900)
      returning id into inv;
      perform app.apply_invoice_paid(inv, 'paystack', 'txn-' || inv);
    end loop;
  end loop;
end $$;

do $$ begin
  if (select streak_months from memberships m join users u on u.id = m.user_id where u.email = 'a@test.co.za') <> 7 then
    raise exception 'FAIL: streak did not accumulate'; end if;
end $$;

-- user5: Gold Pass (50 entries), paid before close. user6: pass refunded (void) -> no entries.
insert into one_off_passes (id, user_id, product_id, giveaway_id, status, amount_cents, gateway, gateway_reference, paid_at, access_starts_at, access_expires_at)
values ('bbbbbbbb-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000005', (select id from pass_products where code = 'gold_14d'),
        'aaaaaaaa-0000-0000-0000-000000000001', 'active', 29900, 'ozow', 'OZ-5', now() - interval '5 days', now() - interval '5 days', now() + interval '9 days'),
       ('bbbbbbbb-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000006', (select id from pass_products where code = 'taster_14d'),
        'aaaaaaaa-0000-0000-0000-000000000001', 'refunded', 12900, 'ozow', 'OZ-6', now() - interval '5 days', now() - interval '5 days', now() + interval '9 days');
insert into one_off_pass_entries (pass_id, giveaway_id, user_id, entries, void) values
  ('bbbbbbbb-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000005', 50, false),
  ('bbbbbbbb-0000-0000-0000-000000000006', 'aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000006', 15, true);

-- user6: free entry route (before close)
insert into free_entries (giveaway_id, user_id, channel, created_at)
values ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000006', 'web_form', now() - interval '3 days');

-- RLS: user 1 sees only their own rows
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
do $$ begin
  if (select count(*) from users) <> 1 then raise exception 'FAIL: RLS users'; end if;
  if (select count(*) from memberships) <> 1 then raise exception 'FAIL: RLS memberships'; end if;
  if (select count(*) from consents) < 3 then raise exception 'FAIL: own consents hidden'; end if;
  if (select count(*) from membership_tiers) <> 3 then raise exception 'FAIL: tiers not public'; end if;
  if (select count(*) from my_consents) < 3 then raise exception 'FAIL: my_consents view'; end if;
  perform * from my_draw_entries;
  begin
    perform * from staff; raise exception 'FAIL: staff readable';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set role anon;
do $$ begin
  if (select count(*) from membership_tiers) <> 3 then raise exception 'FAIL: tiers not public to anon'; end if;
  begin
    perform * from users; raise exception 'FAIL: anon can read users';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- close, freeze, draw
update giveaways set status = 'closed' where slug = 'test-major';
select app.freeze_giveaway('aaaaaaaa-0000-0000-0000-000000000001') as manifest_sha256;

-- frozen means frozen
do $$ begin
  begin
    insert into free_entries (giveaway_id, user_id, channel) values ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'post');
    raise exception 'FAIL: entry added after freeze';
  exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; end;
  begin
    update entry_ledger set entries = 999 where seq = (select min(seq) from entry_ledger);
    raise exception 'FAIL: ledger edited';
  exception when insufficient_privilege then null; end;
end $$;

select position, derivation_idx, ticket_number from app.run_draw('aaaaaaaa-0000-0000-0000-000000000001',
  '5eed' || repeat('ab', 30), 'beaconrandomness0123456789abcdef', 'sig');

-- expected entries: u1 essentials s7 = 10+6; u2 plus s1 = 30; u3 black s12 = 70+70 (cap); u4 = 10;
-- u5 pass = 50; u6 free = 1; staff (u7) and no-phone (u8) excluded; refunded pass excluded.
do $$ declare t bigint; begin
  select total_entries into t from giveaways where slug = 'test-major';
  if t <> 16 + 30 + 140 + 10 + 50 + 1 then raise exception 'FAIL: total entries %', t; end if;
  if exists (select 1 from entry_ledger l join users u on u.id = l.user_id where u.email in ('staff@test.co.za','nophone@test.co.za')) then
    raise exception 'FAIL: ineligible person in ledger'; end if;
  if (select count(*) from draw_results) <> 4 then raise exception 'FAIL: expected 1 winner + 3 reserves'; end if;
  raise notice 'E2E OK: % entries', t;
end $$;

-- Partner applications: anon can submit, cannot read; honeypot and flood control work
set role anon;
select submit_partner_application('Test Gym (Pty) Ltd', 'fitness', 'Sipho Test', 'Sipho@Example.co.za', 'partner-v0',
  'https://example.co.za', null, array['GP','WC','XX'], 'Owner', '+27 82 000 0000', '20% off memberships', null);
select submit_partner_application('Bot Co', 'other', 'Bot', 'bot@example.com', 'partner-v0', null, null, '{}', null, null, null, 'http://spam');
do $$ begin
  begin perform * from partner_applications; raise exception 'FAIL: anon can read partner applications';
  exception when insufficient_privilege then null; end;
  begin perform submit_partner_application('Test Gym', 'fitness', 'Sipho', 'sipho@example.co.za', 'partner-v0');
    raise exception 'FAIL: duplicate within 10 minutes accepted';
  exception when sqlstate '22023' then null; end;
  begin perform submit_partner_application('X', 'fitness', 'Sipho', 'new@example.co.za', 'partner-v0');
    raise exception 'FAIL: too-short business name accepted';
  exception when sqlstate '22023' then null; end;
end $$;
reset role;
do $$ declare r partner_applications; begin
  if (select count(*) from partner_applications) <> 1 then raise exception 'FAIL: expected exactly 1 stored application (honeypot stored?)'; end if;
  select * into r from partner_applications;
  if r.contact_email <> 'sipho@example.co.za' or r.provinces <> array['GP','WC'] then raise exception 'FAIL: normalisation %', r; end if;
end $$;
