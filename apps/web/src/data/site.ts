// Content and config for the marketing site. Copy lives here so it can be reviewed
// against the compliance guardrails (docs/technical-handoff.md, section 7) in one place.

// Where "Join" and app links go: the member portal, served from /app on this same site.
export const PORTAL_URL: string = import.meta.env.PUBLIC_PORTAL_URL || '/app/';
// Same portal; ?signin switches the first screen to "Welcome back" wording.
export const SIGNIN_URL = PORTAL_URL + '?signin';

// Pre-launch: no live draw yet, so the footer gives no dates. When a giveaway is
// scheduled, fill this in (later it will be read from Supabase `giveaways`).
export const nextDraw: null | { name: string; closes: string; drawAt: string } = null;

export const tiers = [
  { code: 'essentials', name: 'Syndicate Member', monthly: 99 },
  { code: 'plus', name: 'Gold VIP', monthly: 249 },
  { code: 'black', name: 'Black Executive', monthly: 499 },
];

export const passFrom = 129; // 14-day pass, Ozow Instant EFT

export const faq: [string, string][] = [
  [
    'What is Soft Life Syndicate?',
    'A South African members’ club. Your membership unlocks member prices at partner brands in fitness, dining, fashion, tech, travel and auto. It also includes complimentary entries into a monthly draw, the Major.',
  ],
  [
    'Is this a lottery?',
    'No. You pay for the discount membership. Draw entries are a free bonus that comes with it, and there’s a free entry route for anyone who isn’t a member. Every draw is independently audited.',
  ],
  [
    'How much does it cost?',
    `Syndicate Member is R${tiers[0].monthly} a month, Gold VIP R${tiers[1].monthly} and Black Executive R${tiers[2].monthly}. Annual plans cost the same as 10 months. One-off passes start at R${passFrom} for 14 days.`,
  ],
  [
    'How do entries work?',
    'Every paid month gives you entries for that month’s Major: 10, 30 or 70 depending on your tier. Your loyalty streak grows them up to 2.0×. Pass entries count for one draw only.',
  ],
  [
    'Can I cancel anytime?',
    'Yes. Cancel in the app and your membership runs until the end of the period you’ve paid for.',
  ],
  [
    'What do you do with my data?',
    'We follow POPIA. Partners only ever see totals, never your name or contact details, unless you choose to share them.',
  ],
];

// Public Supabase config (publishable key is designed for browsers; RLS + RPC checks protect data).
export const SUPABASE_URL = 'https://hoicsphwlywwnrqgvtae.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_-YTX_UaH1mtuIi7ZbRK66A_Zk3CyDf5';
export const PARTNER_CONSENT_VERSION = 'partner-contact-v1-2026-12';
