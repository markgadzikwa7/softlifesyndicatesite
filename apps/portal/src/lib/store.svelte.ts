// App state: session, profile and the member's live data, all read through RLS.
import { createDb, type Database } from '@sls/db';
import type { Session } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY } from './config';

type T = Database['public']['Tables'];
type V = Database['public']['Views'];
export type Profile = T['users']['Row'];
export type Tier = T['membership_tiers']['Row'];
export type Membership = T['memberships']['Row'] & { membership_tiers: Pick<Tier, 'code' | 'name'> | null };
export type Giveaway = T['giveaways']['Row'];
export type DrawEntries = V['my_draw_entries']['Row'];
export type Consent = V['my_consents']['Row'];
export type Offer = T['offers']['Row'] & { partners: { name: string; category: string } | null };
export type LoyaltyRule = T['loyalty_rules']['Row'];
export type Pass = T['pass_products']['Row'];

export const db = createDb(SUPABASE_URL, SUPABASE_KEY);

export const app = $state({
  ready: false,
  session: null as Session | null,
  profile: null as Profile | null,
  membership: null as Membership | null,
  tiers: [] as Tier[],
  passes: [] as Pass[],
  loyalty: [] as LoyaltyRule[],
  giveaways: [] as Giveaway[],
  entries: [] as DrawEntries[],
  consents: [] as Consent[],
  offers: [] as Offer[],
  error: '' as string,
});

export async function loadPublic() {
  const [t, l, g, p] = await Promise.all([
    db.from('membership_tiers').select('*').eq('active', true).order('sort_order'),
    db.from('loyalty_rules').select('*').eq('version', 1).order('min_streak_months'),
    db.from('giveaways').select('*').in('status', ['scheduled', 'open', 'closed', 'frozen', 'drawn', 'verified', 'published'])
      .order('draw_at', { ascending: true }),
    db.from('pass_products').select('*').eq('active', true).order('price_cents'),
  ]);
  app.tiers = t.data ?? [];
  app.passes = p.data ?? [];
  app.loyalty = l.data ?? [];
  app.giveaways = g.data ?? [];
}

export async function loadMember() {
  const uid = app.session?.user.id;
  if (!uid) return;
  const { data: profile } = await db.from('users').select('*').eq('id', uid).maybeSingle();
  app.profile = profile;
  if (!profile) return;
  const [m, e, c, o] = await Promise.all([
    db.from('memberships').select('*, membership_tiers(code, name)')
      .in('status', ['pending_payment', 'active', 'past_due', 'paused']).maybeSingle(),
    db.from('my_draw_entries').select('*'),
    db.from('my_consents').select('*'),
    db.from('offers').select('*, partners(name, category)').order('is_flash', { ascending: false }),
  ]);
  app.membership = (m.data as Membership | null) ?? null;
  app.entries = e.data ?? [];
  app.consents = c.data ?? [];
  app.offers = (o.data as Offer[] | null) ?? [];
}

export async function boot() {
  const { data } = await db.auth.getSession();
  app.session = data.session;
  db.auth.onAuthStateChange((_evt, session) => {
    const changed = session?.user.id !== app.session?.user.id;
    app.session = session;
    if (changed) refresh();
  });
  await refresh();
  app.ready = true;
}

export async function refresh() {
  try {
    await Promise.all([loadPublic(), app.session ? loadMember() : Promise.resolve()]);
    if (!app.session) { app.profile = null; app.membership = null; app.entries = []; app.consents = []; app.offers = []; }
  } catch (e) {
    app.error = e instanceof Error ? e.message : String(e);
  }
}

/** Current open/scheduled Major (or the next one), if any. */
export function currentDraw(): Giveaway | null {
  const now = Date.now();
  return app.giveaways.find((g) => ['scheduled', 'open'].includes(g.status) && new Date(g.closes_at).getTime() > now)
    ?? app.giveaways.find((g) => new Date(g.draw_at).getTime() > now) ?? null;
}

export function consentOn(purpose: string): boolean {
  return app.consents.find((c) => c.purpose === purpose)?.granted ?? false;
}

/** Friendly message from a Supabase/Postgres error. */
export function niceError(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/rate limit/i.test(m)) return 'Too many attempts. Please wait a few minutes and try again.';
  if (/expired|invalid/i.test(m) && /token|otp|code/i.test(m)) return 'That code has expired or is wrong. Request a new one.';
  if (/sms|phone provider|unsupported phone/i.test(m)) return 'Phone verification opens soon. We’ll let you know.';
  return m.replace(/^.*?:\s*/, '') || 'Something went wrong. Please try again.';
}
