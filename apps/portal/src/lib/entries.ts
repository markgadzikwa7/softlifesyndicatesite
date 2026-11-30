// Projected Major entries for an active member, from the published loyalty table.
// Shown as "projected" until the draw freezes; after that the ledger (my_draw_entries) is the truth.
import type { LoyaltyRule, Membership, Tier } from './store.svelte';

export function projected(m: Membership | null, tiers: Tier[], loyalty: LoyaltyRule[]) {
  if (!m || m.status !== 'active') return null;
  const tier = tiers.find((t) => t.id === m.tier_id);
  if (!tier) return null;
  const streak = Math.max(1, m.streak_months);
  const bonus = Math.max(0, ...loyalty.filter((r) => r.tier_id === tier.id && r.min_streak_months <= streak).map((r) => r.bonus_entries));
  const base = tier.base_entries_per_draw;
  return { base, bonus, total: base + bonus, multiplier: (base + bonus) / base, streak, capAt: 11 };
}

export function countdown(iso: string, now = Date.now()) {
  const ms = Math.max(0, new Date(iso).getTime() - now);
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
  return { ms, d, h, m, text: `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m` };
}

export const sast = (iso: string) =>
  new Date(iso).toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' SAST';
