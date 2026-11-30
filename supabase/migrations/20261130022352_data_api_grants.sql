-- This project does not auto-grant new tables to the Data API roles, so RLS policies alone
-- return "permission denied". Grant SELECT only where a policy exists; rows are still filtered
-- by RLS. No INSERT/UPDATE/DELETE for members: writes go through security-definer RPCs.

-- Public catalogue and draw transparency (signed out too: marketing site, rules, verify page)
grant select on public.membership_tiers, public.pass_products, public.loyalty_rules,
                public.giveaways, public.partners to anon, authenticated;

-- Member's own rows (RLS: auth.uid())
grant select on public.users, public.consents, public.memberships, public.invoices,
                public.one_off_passes, public.subscription_entries, public.one_off_pass_entries,
                public.entry_ledger, public.draw_results, public.offer_codes, public.offers
  to authenticated;

-- Member views (security_invoker, so the grants and RLS above still apply underneath)
grant select on public.my_draw_entries, public.my_consents to authenticated;
