-- Brand / partner onboarding requests from /partners.
-- Anonymous visitors can submit through one RPC; nobody can read submissions through the API
-- (RLS on, no policies). Staff read them in the dashboard or via the service role.
-- POPIA: we store business contact details only, with the consent text version and timestamp.

create table partner_applications (
  id              bigint generated always as identity primary key,
  business_name   text not null check (length(business_name) between 2 and 120),
  website         text check (website is null or length(website) <= 200),
  cipc_reg_no     text check (cipc_reg_no is null or length(cipc_reg_no) <= 40),
  category        text not null check (category in
                  ('fitness','fashion','tech','auto','food','travel','beauty','home','other')),
  provinces       text[] not null default '{}',
  contact_name    text not null check (length(contact_name) between 2 and 80),
  contact_role    text check (contact_role is null or length(contact_role) <= 80),
  contact_email   citext not null check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_phone   text check (contact_phone is null or contact_phone ~ '^\+?[0-9 ()-]{7,20}$'),
  offer_idea      text check (offer_idea is null or length(offer_idea) <= 1000),
  consent_version text not null,
  status          text not null default 'new' check (status in ('new','contacted','onboarding','live','declined','spam')),
  ip_address      inet,
  user_agent      text,
  created_at      timestamptz not null default now()
);
create index on partner_applications (status, created_at desc);
create index on partner_applications (contact_email, created_at desc);
alter table partner_applications enable row level security;

create or replace function public.submit_partner_application(
  p_business_name text, p_category text, p_contact_name text, p_contact_email text,
  p_consent_version text,
  p_website text default null, p_cipc_reg_no text default null, p_provinces text[] default '{}',
  p_contact_role text default null, p_contact_phone text default null, p_offer_idea text default null,
  p_company_fax text default null            -- honeypot: real people leave it empty
) returns void
language plpgsql security definer set search_path = public, app, extensions as $$
declare v_email text := lower(trim(p_contact_email));
begin
  if coalesce(p_company_fax, '') <> '' then return; end if;          -- bot: accept silently, store nothing
  if coalesce(trim(p_consent_version), '') = '' then
    raise exception 'consent required' using errcode = '22023';
  end if;
  -- light flood control: one submission per email per 10 minutes, 20 per IP per hour
  if exists (select 1 from partner_applications where contact_email = v_email and created_at > now() - interval '10 minutes') then
    raise exception 'we already have your details: we will be in touch' using errcode = '22023';
  end if;
  if app.request_ip() is not null and (select count(*) from partner_applications
       where ip_address = app.request_ip() and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too many submissions, please try later' using errcode = '22023';
  end if;
  begin
    insert into partner_applications (business_name, website, cipc_reg_no, category, provinces, contact_name,
      contact_role, contact_email, contact_phone, offer_idea, consent_version, ip_address, user_agent)
    values (trim(p_business_name), nullif(trim(p_website), ''), nullif(trim(p_cipc_reg_no), ''), p_category,
      coalesce((select array_agg(x) from unnest(p_provinces) x where x in ('EC','FS','GP','KZN','LP','MP','NC','NW','WC','ONLINE')), '{}'),
      trim(p_contact_name), nullif(trim(p_contact_role), ''), v_email, nullif(trim(p_contact_phone), ''),
      nullif(trim(p_offer_idea), ''), p_consent_version, app.request_ip(), app.request_ua());
  exception when check_violation then
    raise exception 'please check the form: %', sqlerrm using errcode = '22023';
  end;
end $$;

revoke all on function public.submit_partner_application(text, text, text, text, text, text, text, text[], text, text, text, text) from public;
grant execute on function public.submit_partner_application(text, text, text, text, text, text, text, text[], text, text, text, text) to anon, authenticated;
