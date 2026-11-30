-- =====================================================================
-- Soft Life Syndicate: production schema (PostgreSQL 15+/Supabase)
-- Module 3 · v1.0 · 2026-11-03
-- Money is stored as integer cents (ZAR). All timestamps are timestamptz;
-- business-day logic runs in Africa/Johannesburg (SAST, UTC+2, no DST).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext;
create schema if not exists app;          -- private helpers, not exposed via PostgREST

-- ---------------------------------------------------------------------
-- 0. Enums
-- ---------------------------------------------------------------------
create type membership_status as enum
  ('pending_payment','active','past_due','paused','cancelled','lapsed');
create type billing_cycle      as enum ('monthly','annual');
create type pay_gateway        as enum ('paystack','peach','ozow','stitch');
create type invoice_status     as enum ('open','paid','failed','void','refunded','charged_back');
create type decline_class      as enum ('soft','hard','technical');
create type pass_status        as enum ('pending_payment','active','expired','refunded','charged_back','abandoned');
create type giveaway_status    as enum
  ('draft','scheduled','open','closed','frozen','drawn','verified','published','cancelled');
create type entry_source       as enum
  ('subscription_base','subscription_loyalty','one_off_pass','free_alternative');
create type draw_result_status as enum
  ('provisional','eligible','disqualified','accepted','forfeited');
create type offer_type         as enum ('static_code','dynamic_code','affiliate_link');
create type code_status        as enum ('available','assigned','void');
create type partner_status     as enum ('prospect','onboarding','live','paused','churned');
create type staff_role         as enum ('admin','ops','finance','auditor','partner_manager');

-- ---------------------------------------------------------------------
-- 1. Identity & POPIA
-- ---------------------------------------------------------------------
create table users (
  id                 uuid primary key references auth.users(id) on delete restrict,
  email              citext unique not null,
  phone_e164         text unique check (phone_e164 ~ '^\+27[0-9]{9}$'),
  phone_verified_at  timestamptz,
  first_name         text not null,
  last_name          text not null,
  date_of_birth      date not null,
  city               text,
  province           text check (province in ('EC','FS','GP','KZN','LP','MP','NC','NW','WC')),
  referral_code      text unique not null default upper(substr(md5(gen_random_uuid()::text),1,8)),
  referred_by        uuid references users(id),
  is_excluded_person boolean not null default false,   -- staff, directors, partner/supplier staff, auditor (CPA s36 + rules)
  excluded_reason    text,
  fraud_flag         boolean not null default false,
  created_at         timestamptz not null default now(),
  deleted_at         timestamptz,                       -- POPIA erasure = anonymise, keep FK integrity
  constraint adult check (date_of_birth <= (current_date - interval '18 years'))
);

create table staff (
  user_id    uuid primary key references users(id),
  role       staff_role not null,
  mfa_required boolean not null default true,
  created_at timestamptz not null default now()
);

create table consents (                                 -- POPIA s11/s69: purpose-specific, versioned, provable
  id          bigint generated always as identity primary key,
  user_id     uuid not null references users(id),
  purpose     text not null check (purpose in
              ('terms','privacy','giveaway_rules','marketing_email','marketing_sms',
               'marketing_whatsapp','winner_publicity','partner_lead_share')),
  granted     boolean not null,
  doc_version text not null,
  ip_address  inet,
  user_agent  text,
  created_at  timestamptz not null default now()
);
create index on consents (user_id, purpose, created_at desc);

-- ---------------------------------------------------------------------
-- 2. Products: tiers, loyalty rules, one-off pass products
-- ---------------------------------------------------------------------
create table membership_tiers (
  id                    smallint generated always as identity primary key,
  code                  text unique not null,            -- 'essentials','plus','black'
  name                  text not null,
  price_monthly_cents   integer not null check (price_monthly_cents > 0),
  price_annual_cents    integer check (price_annual_cents > 0),
  base_entries_per_draw integer not null check (base_entries_per_draw >= 0),
  sort_order            smallint not null,
  active                boolean not null default true
);

-- Versioned & effective-dated so an auditor can see exactly which rule priced a draw.
create table loyalty_rules (
  id                bigint generated always as identity primary key,
  tier_id           smallint not null references membership_tiers(id),
  version           integer not null,
  min_streak_months integer not null check (min_streak_months >= 1),
  bonus_entries     integer not null check (bonus_entries >= 0),
  effective_from    timestamptz not null,
  effective_to      timestamptz,
  unique (tier_id, version, min_streak_months)
);

create table pass_products (
  id               smallint generated always as identity primary key,
  code             text unique not null,                 -- 'pass_14d'
  name             text not null,
  price_cents      integer not null check (price_cents > 0),
  access_days      integer not null default 14,
  bonus_entries    integer not null check (bonus_entries >= 0),
  active           boolean not null default true
);

-- ---------------------------------------------------------------------
-- 3. Memberships & billing (recurring card)
-- ---------------------------------------------------------------------
create table memberships (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references users(id),
  tier_id                smallint not null references membership_tiers(id),
  status                 membership_status not null default 'pending_payment',
  billing_cycle          billing_cycle not null default 'monthly',
  billing_anchor_day     smallint not null default 25 check (billing_anchor_day between 1 and 28),
  gateway                pay_gateway not null default 'paystack',
  gateway_customer_ref   text,                           -- Paystack customer_code
  gateway_auth_ref       text,                           -- Paystack authorization_code (token, never a PAN)
  card_fingerprint       text,                           -- Paystack authorization.signature, for multi-account detection
  card_last4             text,
  card_exp               text,                           -- 'MM/YYYY' for pre-expiry nudges
  current_period_start   timestamptz,
  current_period_end     timestamptz,
  next_charge_at         timestamptz,
  streak_months          integer not null default 0 check (streak_months >= 0),
  streak_last_paid_period date,                          -- period_start (SAST date) of last paid cycle
  streak_shield_until    timestamptz,                    -- streak frozen (not reset) until this moment
  shields_used_12m       smallint not null default 0,
  cancel_at_period_end   boolean not null default false,
  started_at             timestamptz not null default now(),
  ended_at               timestamptz,
  updated_at             timestamptz not null default now()
);
-- one live membership per person
create unique index one_live_membership on memberships(user_id)
  where status in ('pending_payment','active','past_due','paused');
create index on memberships (status, next_charge_at);

create table membership_events (                        -- state-change log (append-only)
  id            bigint generated always as identity primary key,
  membership_id uuid not null references memberships(id),
  from_status   membership_status,
  to_status     membership_status not null,
  reason        text not null,
  streak_before integer,
  streak_after  integer,
  actor         text not null default 'system',
  created_at    timestamptz not null default now()
);

create table invoices (
  id               uuid primary key default gen_random_uuid(),
  membership_id    uuid not null references memberships(id),
  period_start     timestamptz not null,
  period_end       timestamptz not null,
  amount_cents     integer not null check (amount_cents > 0),
  status           invoice_status not null default 'open',
  attempt_count    smallint not null default 0,
  next_retry_at    timestamptz,
  dunning_stage    smallint not null default 0,
  paid_at          timestamptz,
  paid_via         pay_gateway,
  gateway_reference text unique,                         -- our reference sent to gateway
  created_at       timestamptz not null default now(),
  unique (membership_id, period_start)
);
create index on invoices (status, next_retry_at);

create table payment_attempts (
  id                 bigint generated always as identity primary key,
  invoice_id         uuid not null references invoices(id),
  gateway            pay_gateway not null,
  attempt_no         smallint not null,
  attempted_at       timestamptz not null default now(),
  succeeded          boolean not null,
  gateway_txn_ref    text,
  gateway_code       text,                               -- issuer/gateway response code
  gateway_message    text,
  decline            decline_class,
  unique (invoice_id, attempt_no)
);

-- ---------------------------------------------------------------------
-- 4. Giveaways
-- ---------------------------------------------------------------------
create table giveaways (
  id                 uuid primary key default gen_random_uuid(),
  slug               text unique not null,
  title              text not null,
  prize_description  text not null,
  prize_value_cents  integer not null check (prize_value_cents > 0),
  cadence            text not null check (cadence in ('fortnightly','monthly','major')),
  status             giveaway_status not null default 'draft',
  opens_at           timestamptz not null,
  closes_at          timestamptz not null,               -- entry cut-off = freeze time
  draw_at            timestamptz not null,
  winners_count      smallint not null default 1,
  reserves_count     smallint not null default 3,
  rules_url          text not null,
  rules_sha256       text not null,                      -- hash of the exact rules PDF published
  loyalty_rule_version integer not null,
  -- commit / reveal randomness
  seed_commit_sha256 text,                               -- published before opens_at
  server_seed_hex    text,                               -- revealed only after draw
  beacon_source      text not null default 'drand:quicknet',
  beacon_round       bigint,                             -- fixed before close
  beacon_randomness  text,
  beacon_signature   text,
  -- freeze outputs
  frozen_at          timestamptz,
  total_entries      bigint,
  total_entrants     integer,
  manifest_sha256    text,                               -- published before draw_at
  ledger_head_hash   text,
  drawn_at           timestamptz,
  created_by         uuid references users(id),
  created_at         timestamptz not null default now(),
  check (opens_at < closes_at and closes_at <= draw_at)
);

-- 4a. Recurring grants (accumulating loyalty): one row per member per draw, written at freeze
create table subscription_entries (
  id                bigint generated always as identity primary key,
  giveaway_id       uuid not null references giveaways(id),
  membership_id     uuid not null references memberships(id),
  user_id           uuid not null references users(id),
  tier_code         text not null,
  streak_months     integer not null,                    -- snapshot at freeze
  base_entries      integer not null,
  loyalty_entries   integer not null,
  rule_version      integer not null,
  paid_invoice_id   uuid not null references invoices(id), -- proof of paid access at cut-off
  created_at        timestamptz not null default now(),
  unique (giveaway_id, membership_id)
);

-- 4b. One-off grants: bound to exactly one draw, written at purchase
create table one_off_passes (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references users(id),
  product_id        smallint not null references pass_products(id),
  giveaway_id       uuid not null references giveaways(id), -- the single draw this pass enters
  status            pass_status not null default 'pending_payment',
  amount_cents      integer not null,
  gateway           pay_gateway not null,                -- ozow | stitch
  gateway_reference text unique not null,                -- our TransactionReference
  gateway_txn_id    text unique,                         -- Ozow TransactionId
  paid_at           timestamptz,
  access_starts_at  timestamptz,
  access_expires_at timestamptz,
  created_at        timestamptz not null default now(),
  check (access_expires_at is null or access_expires_at > access_starts_at)
);
create index on one_off_passes (user_id, access_expires_at);

create table one_off_pass_entries (
  id           bigint generated always as identity primary key,
  pass_id      uuid unique not null references one_off_passes(id),
  giveaway_id  uuid not null references giveaways(id),
  user_id      uuid not null references users(id),
  entries      integer not null check (entries > 0),
  void         boolean not null default false,           -- refund/chargeback before freeze
  created_at   timestamptz not null default now()
);

-- 4c. Free alternative entry route (keep available; confirm wording with SA attorney)
create table free_entries (
  id          bigint generated always as identity primary key,
  giveaway_id uuid not null references giveaways(id),
  user_id     uuid not null references users(id),
  channel     text not null check (channel in ('web_form','post')),
  entries     integer not null default 1 check (entries = 1),
  created_at  timestamptz not null default now(),
  unique (giveaway_id, user_id)
);

-- 4d. THE LEDGER: immutable, hash-chained, the only input to a draw
create table entry_ledger (
  seq                     bigint generated always as identity primary key,
  giveaway_id             uuid not null references giveaways(id),
  user_id                 uuid not null references users(id),
  entrant_ref             text not null,                 -- pseudonymous id used in exports (POPIA)
  source                  entry_source not null,
  subscription_entry_id   bigint references subscription_entries(id),
  one_off_pass_entry_id   bigint references one_off_pass_entries(id),
  free_entry_id           bigint references free_entries(id),
  entries                 integer not null check (entries > 0),
  ticket_from             bigint not null,               -- inclusive, 1-based
  ticket_to               bigint not null,
  prev_hash               text not null,
  row_hash                text not null unique,
  created_at              timestamptz not null default now(),
  -- exactly one origin per row, matching its source
  constraint one_origin check (num_nonnulls(subscription_entry_id, one_off_pass_entry_id, free_entry_id) = 1
    and (source not in ('subscription_base','subscription_loyalty') or subscription_entry_id is not null)
    and (source <> 'one_off_pass'     or one_off_pass_entry_id is not null)
    and (source <> 'free_alternative' or free_entry_id is not null)),
  constraint ticket_span check (ticket_to - ticket_from + 1 = entries)
);
create index on entry_ledger (giveaway_id, seq);
create index on entry_ledger (giveaway_id, ticket_from);

create table draw_results (
  id             bigint generated always as identity primary key,
  giveaway_id    uuid not null references giveaways(id),
  position       smallint not null,                      -- 1..winners_count = winners, then reserves
  derivation_idx integer not null,                       -- k used in sha256(seed||k)
  ticket_number  bigint not null,
  ledger_seq     bigint not null references entry_ledger(seq),
  user_id        uuid not null references users(id),
  status         draw_result_status not null default 'provisional',
  status_reason  text,
  notified_at    timestamptz,
  accepted_at    timestamptz,
  created_at     timestamptz not null default now(),
  unique (giveaway_id, position),
  unique (giveaway_id, user_id)
);

create table audit_exports (
  id            bigint generated always as identity primary key,
  giveaway_id   uuid not null references giveaways(id),
  pack_uri      text not null,                           -- s3://sls-audit-af-south-1/... (Object Lock)
  pack_sha256   text not null,
  files         jsonb not null,                          -- [{name, sha256, bytes}]
  generated_by  uuid not null references users(id),
  generated_at  timestamptz not null default now()
);

create table auditor_attestations (
  id                bigint generated always as identity primary key,
  giveaway_id       uuid not null references giveaways(id),
  auditor_user_id   uuid not null references users(id),
  firm_name         text not null,
  professional_reg  text not null,                       -- e.g. SAICA CA(SA) no. / LPC no.
  verify_output_sha256 text not null,                    -- hash of verify.py report they ran
  result            text not null check (result in ('certified','qualified','rejected')),
  notes             text,
  signed_pdf_uri    text not null,
  signed_pdf_sha256 text not null,
  attested_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. Partners & offers
-- ---------------------------------------------------------------------
create table partners (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  legal_name            text,
  cipc_reg_no           text,
  category              text not null check (category in
                        ('fitness','fashion','tech','auto','food','travel','beauty','home','other')),
  status                partner_status not null default 'prospect',
  logo_url              text,
  website_url           text,
  contact_name          text,
  contact_email         citext,
  operator_agreement_at timestamptz,                     -- POPIA s21 operator / data-sharing agreement signed
  lead_share_allowed    boolean not null default false,
  created_at            timestamptz not null default now()
);

create table offers (
  id                   uuid primary key default gen_random_uuid(),
  partner_id           uuid not null references partners(id),
  title                text not null,                    -- '25% off Superbalist full-price'
  description          text,
  terms                text,
  offer_type           offer_type not null,
  static_code          text,
  affiliate_url        text,                             -- template, e.g. https://x.co/?sub={click_id}
  min_tier_order       smallint not null default 1,      -- membership_tiers.sort_order required
  pass_holders_allowed boolean not null default true,
  per_user_limit       integer,                          -- dynamic codes per member per offer
  starts_at            timestamptz not null default now(),
  ends_at              timestamptz,
  is_flash             boolean not null default false,
  status               text not null default 'draft' check (status in ('draft','live','paused','ended')),
  created_at           timestamptz not null default now(),
  constraint type_fields check (
       (offer_type = 'static_code'    and static_code is not null and affiliate_url is null)
    or (offer_type = 'dynamic_code'   and static_code is null and affiliate_url is null)
    or (offer_type = 'affiliate_link' and affiliate_url is not null))
);
create index on offers (status, ends_at);

create table offer_codes (                              -- pool for single-use dynamic codes
  id           bigint generated always as identity primary key,
  offer_id     uuid not null references offers(id),
  code         text not null,
  status       code_status not null default 'available',
  assigned_to  uuid references users(id),
  assigned_at  timestamptz,
  unique (offer_id, code)
);
create index offer_codes_available on offer_codes (offer_id) where status = 'available';

create table offer_events (                             -- reveals, copies, clicks: partner reporting
  id          bigint generated always as identity primary key,
  offer_id    uuid not null references offers(id),
  user_id     uuid not null references users(id),
  event       text not null check (event in ('view','reveal','copy','click','conversion')),
  code_id     bigint references offer_codes(id),
  click_id    uuid default gen_random_uuid(),
  created_at  timestamptz not null default now()
);
create index on offer_events (offer_id, created_at);

-- ---------------------------------------------------------------------
-- 6. Integration plumbing
-- ---------------------------------------------------------------------
create table webhook_events (
  id              bigint generated always as identity primary key,
  provider        pay_gateway not null,
  provider_event_id text not null,                       -- Paystack: event+data.id; Ozow: TransactionId+Status
  event_type      text not null,
  signature_valid boolean not null,
  payload         jsonb not null,
  received_at     timestamptz not null default now(),
  processed_at    timestamptz,
  process_error   text,
  unique (provider, provider_event_id)
);

create table notifications (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references users(id),
  channel      text not null check (channel in ('email','sms','whatsapp','push')),
  template     text not null,
  dedupe_key   text unique,                              -- e.g. 'dunning:<invoice>:stage2:sms'
  provider_ref text,
  status       text not null default 'queued',
  created_at   timestamptz not null default now()
);

create table admin_audit_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid references users(id),
  action     text not null,
  entity     text not null,
  entity_id  text not null,
  before     jsonb,
  after      jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- 7. Immutability: ledger + logs are append-only, even for the service role
-- =====================================================================
create or replace function app.forbid_mutation() returns trigger language plpgsql as $$
begin
  raise exception '% is append-only (% blocked)', tg_table_name, tg_op
    using errcode = 'insufficient_privilege';
end $$;

create trigger entry_ledger_immutable before update or delete on entry_ledger
  for each row execute function app.forbid_mutation();
create trigger entry_ledger_no_truncate before truncate on entry_ledger
  for each statement execute function app.forbid_mutation();
create trigger membership_events_immutable before update or delete on membership_events
  for each row execute function app.forbid_mutation();
create trigger admin_audit_immutable before update or delete on admin_audit_log
  for each row execute function app.forbid_mutation();
create trigger attestations_immutable before update or delete on auditor_attestations
  for each row execute function app.forbid_mutation();

-- Grants are frozen once the draw is frozen.
create or replace function app.forbid_after_freeze() returns trigger language plpgsql as $$
declare g giveaway_status;
begin
  select status into g from giveaways where id = coalesce(new.giveaway_id, old.giveaway_id);
  if g in ('frozen','drawn','verified','published') then
    raise exception 'giveaway is %: % on % blocked', g, tg_op, tg_table_name;
  end if;
  return coalesce(new, old);
end $$;
create trigger sub_entries_lock before insert or update or delete on subscription_entries
  for each row execute function app.forbid_after_freeze();
create trigger pass_entries_lock before insert or update or delete on one_off_pass_entries
  for each row execute function app.forbid_after_freeze();
create trigger free_entries_lock before insert or update or delete on free_entries
  for each row execute function app.forbid_after_freeze();

-- Hash chain: row_hash = sha256(prev_hash | canonical row). Computed in-db, never trusted from client.
create or replace function app.ledger_canonical(r entry_ledger) returns text language sql immutable as $$
  select concat_ws('|', r.giveaway_id, r.entrant_ref, r.source,
                   coalesce(r.subscription_entry_id::text,''), coalesce(r.one_off_pass_entry_id::text,''),
                   coalesce(r.free_entry_id::text,''), r.entries, r.ticket_from, r.ticket_to)
$$;

create or replace function app.ledger_chain() returns trigger language plpgsql as $$
declare prev text;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.giveaway_id::text, 0));
  select row_hash into prev from entry_ledger
   where giveaway_id = new.giveaway_id order by seq desc limit 1;
  new.prev_hash := coalesce(prev, encode(extensions.digest('GENESIS|' || new.giveaway_id::text, 'sha256'), 'hex'));
  new.row_hash  := encode(extensions.digest(new.prev_hash || '|' || app.ledger_canonical(new), 'sha256'), 'hex');
  return new;
end $$;
create trigger entry_ledger_chain before insert on entry_ledger
  for each row execute function app.ledger_chain();

-- =====================================================================
-- 8. Core functions
-- =====================================================================

-- 8a. Loyalty bonus for a tier/streak under a rule version
create or replace function app.loyalty_bonus(p_tier smallint, p_streak int, p_version int)
returns int language sql stable as $$
  select coalesce(max(bonus_entries), 0) from loyalty_rules
   where tier_id = p_tier and version = p_version and min_streak_months <= p_streak
$$;

-- 8b. Claim a single-use code atomically (no double-assignment under load)
create or replace function public.claim_offer_code(p_offer uuid)
returns text language plpgsql security definer set search_path = public, app as $$
declare v_user uuid := auth.uid(); v_code offer_codes; v_limit int;
begin
  select per_user_limit into v_limit from offers where id = p_offer and offer_type = 'dynamic_code' and status = 'live';
  if not found then raise exception 'offer not available'; end if;
  if not app.has_portal_access(v_user) then raise exception 'membership or pass required'; end if;
  if v_limit is not null and (select count(*) from offer_codes where offer_id = p_offer and assigned_to = v_user) >= v_limit then
    raise exception 'limit reached';
  end if;
  update offer_codes set status = 'assigned', assigned_to = v_user, assigned_at = now()
   where id = (select id from offer_codes where offer_id = p_offer and status = 'available'
               order by id limit 1 for update skip locked)
   returning * into v_code;
  if v_code.id is null then raise exception 'codes exhausted'; end if;
  insert into offer_events(offer_id, user_id, event, code_id) values (p_offer, v_user, 'reveal', v_code.id);
  return v_code.code;
end $$;

create or replace function app.has_portal_access(p_user uuid) returns boolean language sql stable as $$
  select exists (select 1 from memberships m where m.user_id = p_user
                   and (m.status = 'active'
                        or (m.status = 'past_due' and now() < m.current_period_end + interval '7 days')))
      or exists (select 1 from one_off_passes p where p.user_id = p_user and p.status = 'active'
                   and now() between p.access_starts_at and p.access_expires_at)
$$;

-- 8c. Record a paid recurring invoice: advances period + streak (or resumes it under Streak Shield)
create or replace function app.apply_invoice_paid(p_invoice uuid, p_gateway pay_gateway, p_txn text)
returns void language plpgsql as $$
declare i invoices; m memberships; new_streak int; prev_status membership_status;
begin
  select * into i from invoices where id = p_invoice for update;
  if i.status = 'paid' then return; end if;                       -- idempotent
  select * into m from memberships where id = i.membership_id for update;
  prev_status := m.status;

  -- continuous if last paid period is the immediately preceding one, or the shield is still up
  if m.streak_last_paid_period is null then
    new_streak := 1;
  elsif (i.period_start at time zone 'Africa/Johannesburg')::date
          = (m.streak_last_paid_period + case m.billing_cycle when 'monthly' then interval '1 month' else interval '1 year' end)::date
        or (m.streak_shield_until is not null and now() <= m.streak_shield_until) then
    new_streak := m.streak_months + case m.billing_cycle when 'monthly' then 1 else 12 end;
  else
    new_streak := 1;
  end if;

  update invoices set status = 'paid', paid_at = now(), paid_via = p_gateway, next_retry_at = null where id = i.id;
  update memberships set status = 'active',
         current_period_start = i.period_start, current_period_end = i.period_end,
         next_charge_at = i.period_end, streak_months = new_streak,
         streak_last_paid_period = (i.period_start at time zone 'Africa/Johannesburg')::date,
         streak_shield_until = null, updated_at = now()
   where id = m.id;
  insert into membership_events(membership_id, from_status, to_status, reason, streak_before, streak_after)
  values (m.id, prev_status, 'active', 'invoice_paid:' || p_gateway || ':' || coalesce(p_txn,''), m.streak_months, new_streak);
end $$;

-- 8d. FREEZE: snapshot eligibility, write grants + ledger, assign ticket ranges, compute manifest hash
create or replace function app.freeze_giveaway(p_giveaway uuid)
returns text language plpgsql as $$
declare g giveaways; next_ticket bigint := 1; r record; manifest text := ''; v_head text;
begin
  select * into g from giveaways where id = p_giveaway for update;
  if g.status <> 'closed' then raise exception 'giveaway must be closed (is %)', g.status; end if;
  if g.seed_commit_sha256 is null or g.beacon_round is null then raise exception 'randomness not committed'; end if;

  -- (1) recurring grants: active + paid for the period covering the cut-off
  insert into subscription_entries(giveaway_id, membership_id, user_id, tier_code, streak_months,
                                   base_entries, loyalty_entries, rule_version, paid_invoice_id)
  select g.id, m.id, m.user_id, t.code, m.streak_months, t.base_entries_per_draw,
         app.loyalty_bonus(t.id, m.streak_months, g.loyalty_rule_version), g.loyalty_rule_version, inv.id
    from memberships m
    join membership_tiers t on t.id = m.tier_id
    join users u on u.id = m.user_id
    join lateral (select id from invoices
                   where membership_id = m.id and status = 'paid'
                     and period_start <= g.closes_at and period_end > g.closes_at
                   order by paid_at desc limit 1) inv on true
   where m.status = 'active'
     and u.deleted_at is null and not u.is_excluded_person and not u.fraud_flag
     and u.phone_verified_at is not null;

  -- (2) ledger rows in a deterministic order, tickets assigned contiguously
  for r in
    select * from (
      select u.id user_id, 'subscription_base'::entry_source src, se.id sub_id, null::bigint pass_id, null::bigint free_id,
             se.base_entries n, se.membership_id::text ord
        from subscription_entries se join users u on u.id = se.user_id
       where se.giveaway_id = g.id and se.base_entries > 0
      union all
      select se.user_id, 'subscription_loyalty', se.id, null, null, se.loyalty_entries, se.membership_id::text
        from subscription_entries se where se.giveaway_id = g.id and se.loyalty_entries > 0
      union all
      select pe.user_id, 'one_off_pass', null, pe.id, null, pe.entries, pe.pass_id::text
        from one_off_pass_entries pe
        join one_off_passes p on p.id = pe.pass_id
        join users u on u.id = pe.user_id
       where pe.giveaway_id = g.id and not pe.void and p.status in ('active','expired')
         and p.paid_at <= g.closes_at
         and u.deleted_at is null and not u.is_excluded_person and not u.fraud_flag
      union all
      select fe.user_id, 'free_alternative', null, null, fe.id, fe.entries, fe.id::text
        from free_entries fe join users u on u.id = fe.user_id
       where fe.giveaway_id = g.id and fe.created_at <= g.closes_at
         and u.deleted_at is null and not u.is_excluded_person and not u.fraud_flag
    ) x order by src, ord
  loop
    insert into entry_ledger(giveaway_id, user_id, entrant_ref, source, subscription_entry_id,
                             one_off_pass_entry_id, free_entry_id, entries, ticket_from, ticket_to, prev_hash, row_hash)
    values (g.id, r.user_id,
            'E-' || upper(substr(encode(extensions.digest(g.id::text || r.user_id::text, 'sha256'),'hex'),1,12)),
            r.src, r.sub_id, r.pass_id, r.free_id, r.n, next_ticket, next_ticket + r.n - 1, '', '');
    next_ticket := next_ticket + r.n;
  end loop;

  if next_ticket = 1 then raise exception 'no eligible entries'; end if;

  -- (3) manifest = ordered row hashes; its sha256 is published before the draw
  select string_agg(row_hash, E'\n' order by seq), (array_agg(row_hash order by seq desc))[1]
    into manifest, v_head from entry_ledger where giveaway_id = g.id;

  update giveaways set status = 'frozen', frozen_at = now(),
         total_entries = next_ticket - 1,
         total_entrants = (select count(distinct user_id) from entry_ledger where giveaway_id = g.id),
         manifest_sha256 = encode(extensions.digest(manifest, 'sha256'), 'hex'),
         ledger_head_hash = v_head
   where id = g.id;
  return encode(extensions.digest(manifest, 'sha256'), 'hex');
end $$;

-- 8e. DRAW: reveal seed + beacon -> deterministic winners and reserves (one prize per person)
create or replace function app.ticket_for(p_seed text, p_k int, p_total bigint) returns bigint
language sql immutable as $$
  -- first 15 hex chars (60 bits) of sha256(seed|k) mod total, +1. Bias < total/2^60: negligible.
  select (('x' || lpad(substr(encode(extensions.digest(p_seed || '|' || p_k, 'sha256'),'hex'),1,15),16,'0'))::bit(64)::bigint % p_total) + 1
$$;

create or replace function app.run_draw(p_giveaway uuid, p_server_seed_hex text,
                                        p_beacon_randomness text, p_beacon_signature text)
returns setof draw_results language plpgsql as $$
declare g giveaways; seed text; k int := 0; pos int := 0; t bigint; l entry_ledger;
        need int; picked uuid[] := '{}';
begin
  select * into g from giveaways where id = p_giveaway for update;
  if g.status <> 'frozen' then raise exception 'giveaway must be frozen'; end if;
  if now() < g.draw_at then raise exception 'too early'; end if;
  if encode(extensions.digest(decode(p_server_seed_hex,'hex'), 'sha256'),'hex') <> g.seed_commit_sha256 then
    raise exception 'server seed does not match commitment';
  end if;

  seed := encode(extensions.digest(p_server_seed_hex || '|' || p_beacon_randomness || '|' || g.id::text, 'sha256'),'hex');
  need := g.winners_count + g.reserves_count;

  while pos < need loop
    k := k + 1;
    if k > 10000 then exit; end if;                              -- fewer unique entrants than places
    t := app.ticket_for(seed, k, g.total_entries);
    select * into l from entry_ledger
     where giveaway_id = g.id and t between ticket_from and ticket_to;
    if l.user_id = any(picked) then continue; end if;            -- one prize per person
    pos := pos + 1; picked := picked || l.user_id;
    insert into draw_results(giveaway_id, position, derivation_idx, ticket_number, ledger_seq, user_id)
    values (g.id, pos, k, t, l.seq, l.user_id);
  end loop;

  update giveaways set status = 'drawn', drawn_at = now(), server_seed_hex = p_server_seed_hex,
         beacon_randomness = p_beacon_randomness, beacon_signature = p_beacon_signature
   where id = g.id;
  return query select * from draw_results where giveaway_id = g.id order by position;
end $$;

-- =====================================================================
-- 9. Row Level Security (Supabase): members see only their own rows;
--    staff access goes through server-side service role + admin_audit_log.
-- =====================================================================
alter table users                enable row level security;
alter table consents             enable row level security;
alter table memberships          enable row level security;
alter table invoices             enable row level security;
alter table one_off_passes       enable row level security;
alter table subscription_entries enable row level security;
alter table one_off_pass_entries enable row level security;
alter table entry_ledger         enable row level security;
alter table draw_results         enable row level security;
alter table offers               enable row level security;
alter table partners             enable row level security;
alter table offer_codes          enable row level security;
alter table giveaways            enable row level security;

create policy own_user        on users                for select using (id = auth.uid());
create policy own_consents    on consents             for select using (user_id = auth.uid());
create policy own_membership  on memberships          for select using (user_id = auth.uid());
create policy own_invoices    on invoices             for select using (membership_id in (select id from memberships where user_id = auth.uid()));
create policy own_passes      on one_off_passes       for select using (user_id = auth.uid());
create policy own_sub_entries on subscription_entries for select using (user_id = auth.uid());
create policy own_pass_entries on one_off_pass_entries for select using (user_id = auth.uid());
create policy own_ledger      on entry_ledger         for select using (user_id = auth.uid());
create policy own_results     on draw_results         for select using (user_id = auth.uid());
create policy own_codes       on offer_codes          for select using (assigned_to = auth.uid());
create policy public_giveaways on giveaways           for select using (status <> 'draft');
create policy live_partners   on partners             for select using (status = 'live');
create policy live_offers     on offers               for select using (status = 'live' and app.has_portal_access(auth.uid()));
-- No insert/update/delete policies for members: all writes go through server routes / security-definer RPCs.

-- Member-facing view: entries in the next draw, split by source
create or replace view my_draw_entries with (security_invoker = true) as
select g.id giveaway_id, g.title, g.draw_at,
       coalesce(sum(l.entries) filter (where l.source = 'subscription_base'), 0)    as base_entries,
       coalesce(sum(l.entries) filter (where l.source = 'subscription_loyalty'), 0) as loyalty_entries,
       coalesce(sum(l.entries) filter (where l.source = 'one_off_pass'), 0)         as pass_entries,
       coalesce(sum(l.entries), 0) as total_entries
  from giveaways g left join entry_ledger l on l.giveaway_id = g.id and l.user_id = auth.uid()
 where g.status <> 'draft'
 group by g.id;

-- Deny-by-default: every other public table gets RLS with no member policy (service role only).
do $$ declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' and not rowsecurity loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- RLS policies call app.has_portal_access; members need execute on it, nothing else in app.
alter function app.has_portal_access(uuid) security definer set search_path = public;
revoke all on all functions in schema app from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant usage on schema app to authenticated;
    grant execute on function app.has_portal_access(uuid) to authenticated;
    grant execute on function public.claim_offer_code(uuid) to authenticated;
  end if;
end $$;
