// Concierge v1: intent matching over a fixed, fact-checked answer set, filled with live data.
// No model, no network calls: every answer is something we can stand behind.
// Matching: normalise -> tokens (stopwords dropped, light stemming) -> score each intent by
// weighted keywords and phrases -> best intent above a threshold, otherwise suggest the closest.
// Facts come from the DB (tiers, passes, loyalty, draws, offers) or decided policy
// (claude/module-1-pricing-architecture.md, claude/technical-handoff.md). Keep both in step.

export interface Ctx {
  firstName?: string;
  signedIn: boolean;
  tiers: { name: string; price_monthly_cents: number; price_annual_cents?: number | null; base_entries_per_draw: number }[];
  passes: { name: string; price_cents: number; access_days: number; bonus_entries: number }[];
  draw: { title: string; closes_at: string; draw_at: string } | null;
  projected: { total: number; streak: number; multiplier: number } | null;
  memberStatus: string | null;
  offersLive: number;
  phoneVerified: boolean;
  rand: (cents: number) => string;
  sast: (iso: string) => string;
  origin: string;
}

export interface Intent {
  id: string;
  label: string;                 // shown as a suggestion chip
  keys: Record<string, number>;  // stemmed token -> weight
  phrases?: [RegExp, number][];  // whole-question patterns -> weight
  answer: (c: Ctx) => string;
}

const STOP = new Set(('a an and are as at be been but by can could did do does doing for from get got had has have how i if im in is it its ' +
  'just me my of on or our please so tell that the their them then there these they this to us was we what whats when where which who why ' +
  'will with would you your yours about any anything some there here know want need like should am hey hi hello thanks thank much many ' +
  'one ones go going make way also really still out up').split(' '));

/** lower-case, strip punctuation, drop stopwords, crude stemming (plural/-ing/-ed). */
const stem = (w: string) => (w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, '').replace(/e$/, '') : w);
export function tokens(q: string): string[] {
  return q.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9+ ]+/g, ' ').split(/\s+/)
    .filter((w) => w && !STOP.has(w)).map(stem);
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export const INTENTS: Intent[] = [
  {
    id: 'draw_when', label: 'When is the next Major?',
    keys: { major: 2, close: 3, clos: 3, next: 2, date: 2, deadline: 3, draw: 1, start: 1, open: 1, announc: 2, live: 1 },
    phrases: [[/\bwhen\b.*\b(draw|major|close|giveaway)/i, 4]],
    answer: (c) => c.draw
      ? `${c.draw.title} closes ${c.sast(c.draw.closes_at)}, and the live draw is ${c.sast(c.draw.draw_at)}.` +
        (c.projected ? ` You’re in with ${c.projected.total} projected entries.` : c.signedIn ? ' Active members are entered automatically.' : '')
      : 'The first Major hasn’t been scheduled yet. Its prize, dates and rules are published before entries open, and every active member is entered automatically.',
  },
  {
    id: 'prizes', label: 'What prizes can I win?',
    keys: { prize: 4, grab: 4, win: 3, winn: 2, iphone: 3, phone: 1, car: 3, holiday: 3, safari: 3, trip: 2, gym: 1, giveaway: 2, reward: 1 },
    phrases: [[/up for grabs|can i win|what.{0,10}(win|prize)/i, 5]],
    answer: () => 'The Major is our big monthly prize: think six months at a luxury gym, an iPhone 18 Pro Max, a safari lodge escape or a brand-new car. Between Majors there are flash prizes like fuel, grocery and data vouchers. Each draw’s exact prize and value are set out in its published rules before entries open.',
  },
  {
    id: 'flash', label: 'What are flash prizes?',
    keys: { flash: 5, fuel: 4, petrol: 4, voucher: 4, grocery: 4, groceri: 4, airtime: 4, takealot: 3, uber: 3, engen: 3, shell: 3, checker: 3, woolworth: 3 },
    answer: () => 'Flash prizes are smaller drops between the Majors: fuel vouchers (Engen, Shell, Astron Energy and others), grocery vouchers (Checkers, Woolworths, Pick n Pay), online shopping, takeaways and data or airtime. Members are entered automatically. We buy the vouchers ourselves; the retailers aren’t sponsors.',
  },
  {
    id: 'price', label: 'How much is membership?',
    keys: { price: 4, cost: 4, fee: 3, pay: 1, r99: 4, r249: 4, r499: 4, expensive: 3, cheap: 3, afford: 3, plan: 2, tier: 2, membership: 1, subscription: 2, monthly: 2, annual: 2, month: 1 },
    phrases: [[/how much/i, 4]],
    answer: (c) => c.tiers.length
      ? `${list(c.tiers.map((t) => `${t.name} is ${c.rand(t.price_monthly_cents)} a month`))}. Annual plans cost the same as 10 months. ` +
        `Prefer not to subscribe? Passes start at ${c.passes.length ? c.rand(Math.min(...c.passes.map((p) => p.price_cents))) : 'R129'}. Card payments open soon.`
      : 'Memberships start at R99 a month, with annual plans at the price of 10 months. Card payments open soon.',
  },
  {
    id: 'tiers', label: 'What’s the difference between tiers?',
    keys: { difference: 4, differ: 4, compare: 4, gold: 3, black: 3, executive: 3, vip: 2, upgrade: 3, downgrade: 3, better: 2, tier: 2, level: 2, which: 1 },
    answer: (c) => c.tiers.length
      ? `Every tier gets the full perks portal. Higher tiers get more Major entries each draw: ${list(c.tiers.map((t) => `${t.name} ${t.base_entries_per_draw}`))}, before your streak bonus. ` +
        'Upgrades apply straight away; downgrades take effect at the end of the period you’ve paid for.'
      : 'Every tier gets the full perks portal; higher tiers get more Major entries per draw.',
  },
  {
    id: 'passes', label: 'Can I buy a once-off pass?',
    keys: { pass: 5, once: 3, oneoff: 4, off: 1, taster: 4, drop: 2, '14': 2, day: 1, trial: 3, temporary: 3, without: 1, commit: 3, subscrib: 1 },
    phrases: [[/once[- ]?off|one[- ]?off|no (subscription|commitment)|pay (just )?once|single payment/i, 6], [/(don.?t|do not) want (a |to )?(subscription|subscribe|commit)/i, 7]],
    answer: (c) => (c.passes.length
      ? `Yes. ${list(c.passes.map((p) => `${p.name} ${c.rand(p.price_cents)} for ${p.access_days} days`))}. `
      : 'Yes, passes give full perks access for 14 or 30 days. ') +
      'A pass includes complimentary entries into one Monthly Major and simply expires, with nothing to cancel. Passes will be paid by Instant EFT.',
  },
  {
    id: 'entries', label: 'How many entries do I get?',
    keys: { entry: 3, entri: 3, chance: 3, ticket: 3, many: 1, count: 2, total: 2, more: 1 },
    phrases: [[/how many (entries|chances)/i, 5], [/my entries/i, 4]],
    answer: (c) => {
      const base = c.tiers.length ? list(c.tiers.map((t) => `${t.name} ${t.base_entries_per_draw}`)) : '';
      const mine = c.projected ? `Right now you have ${c.projected.total} projected Major entries (streak ${c.projected.streak}, ${c.projected.multiplier.toFixed(1)}×). ` : '';
      return mine + (base ? `Each tier starts at ${base} entries per Major, ` : 'Entries depend on your tier, ') +
        'growing 10% for every month in a row you stay a member, up to 2.0×. Entries are complimentary: you never pay for them, and there’s a free entry route too. No one can hold more than 500 entries in a draw.';
    },
  },
  {
    id: 'streak', label: 'How does my streak grow?',
    keys: { streak: 5, loyalty: 4, multiplier: 4, bonus: 3, grow: 2, consecutive: 3, row: 2, longer: 2, reward: 1, carry: 3, accumulat: 4, build: 2 },
    phrases: [[/carry (over|forward)|roll over|stay(ing)? (a )?member|stay(ing)? longer|the longer/i, 7]],
    answer: () => 'Every month in a row you’re a paid member adds 10% to your Major entries, up to 2.0× from month 11. Annual members get all 12 months at once.',
  },
  {
    id: 'missed', label: 'What if a payment fails?',
    keys: { fail: 4, miss: 4, missed: 4, declin: 4, bounce: 6, late: 3, grace: 5, insufficient: 3, funds: 2, card: 1, retry: 3, lapse: 3, pause: 2 },
    phrases: [[/(payment|debit|card|eft).{0,20}(didn.?t|did not|not|won.?t) (go through|work|clear)/i, 8], [/(don.?t|do not|won.?t) have (the |enough )?money|can.?t (pay|afford)|short (on|of) (cash|money)/i, 8]],
    answer: () => 'You get a 7-day grace period with your perks and streak kept, and we retry around payday (the 26th, 28th and 1st). If it still isn’t paid, your membership pauses and that month’s entries are forfeited. When you come back your streak drops by 3 months rather than resetting to zero.',
  },
  {
    id: 'billing', label: 'When will I be charged?',
    keys: { charg: 4, debit: 4, bill: 4, billing: 4, payday: 4, '25th': 4, date: 1, invoice: 3, deduct: 4, money: 2 },
    phrases: [[/take (the |my )?money|money (go|come|leave)s? (off|out)/i, 6]],
    answer: () => 'Everyone is billed on the 25th, payday. Your first month is pro-rated so you only pay for the days until then. Card payments open soon; passes will use Instant EFT.',
  },
  {
    id: 'cancel', label: 'How do I cancel?',
    keys: { cancel: 5, stop: 3, quit: 4, leave: 3, unsubscrib: 4, refund: 4, money: 1, back: 1, end: 1 },
    phrases: [[/money back|refund|reimburs/i, 6]],
    answer: () => 'Once payments open you’ll be able to cancel any time from Me, and your perks run to the end of the period you’ve paid for. Monthly plans aren’t refunded part-way; annual plans can be refunded within 14 days of purchase. Passes simply expire.',
  },
  {
    id: 'fair', label: 'How does the draw work?',
    keys: { fair: 4, rigg: 5, fix: 3, check: 2, cheat: 5, scam: 5, legit: 4, trust: 3, audit: 4, auditor: 4, random: 4, verif: 2, transparen: 4, work: 1, pick: 2, chosen: 3, choose: 3, draw: 1 },
    phrases: [[/how (is|are) (the )?(winner|draw)/i, 5], [/how does the draw/i, 6]],
    answer: () => 'Before entries open we publish a cryptographic seed. At close the entry list is frozen in a tamper-evident ledger, and a public randomness beacon picks the result live, at the time set in the rules. An independent auditor checks every draw, and anyone can re-run the verification from the published files.',
  },
  {
    id: 'free', label: 'Can I enter without paying?',
    keys: { free: 5, without: 3, paying: 3, nothing: 2, cost: 0, postal: 4, alternative: 3 },
    phrases: [[/without (paying|buying|a membership)/i, 6], [/free entry/i, 6]],
    answer: (c) => `Yes. There’s always a free entry route: see ${c.origin}/free-entry. Membership is for the perks; entries are a complimentary bonus, never something you buy.`,
  },
  {
    id: 'legal', label: 'Is this legal?',
    keys: { legal: 5, law: 4, allow: 3, regulat: 4, cpa: 5, licens: 4, lawful: 5, legit: 2, gambl: 6, lotter: 6, betting: 6, casino: 6 }, // match-only
    answer: () => 'Yes. You pay for the perks portal; giveaway entries are a free promotional bonus, run as promotional competitions under section 36 of the Consumer Protection Act. There’s always a free entry route, the rules are published for every draw, and an independent auditor checks the results.',
  },
  {
    id: 'privacy', label: 'What do you do with my data?',
    keys: { data: 3, privacy: 5, private: 4, popia: 6, personal: 3, information: 2, info: 2, share: 3, sell: 4, spam: 3, delete: 2, marketing: 2 },
    phrases: [[/my (data|details|information)/i, 5], [/(partner|brand|compan)\w*.{0,20}(get|see|have|share|access).{0,20}(my|our) (\w+ )?(data|details|number|email|info|name)/i, 9]],
    answer: () => 'We follow POPIA. We never sell your data. Partners only see totals (views, reveals, redemptions), never your name or contact details, unless you switch on sharing under Me › Your choices. Marketing messages are off unless you turn them on, and you can change any choice at any time.',
  },
  {
    id: 'partners', label: 'Which partners are live?',
    keys: { partner: 3, brand: 3, store: 2, shop: 2, discount: 3, deal: 3, perk: 3, offer: 3, code: 2, save: 2, saving: 2, restaurant: 2, live: 1 },
    phrases: [[/where (can|do) i use|what.{0,12}(perks|discounts|deals)/i, 6]],
    answer: (c) => c.offersLive
      ? `There are ${c.offersLive} live perks right now. Open Perks to browse them by category and reveal codes.`
      : 'We’re signing our first South African partners in fitness, dining, fashion, tech, travel and auto. They’ll appear in Perks the moment they go live, and you’ll only ever see savings that partners have confirmed.',
  },
  {
    id: 'become_partner', label: 'I own a business. Can I partner?',
    keys: { business: 4, company: 3, own: 2, owner: 4, list: 2, listing: 4, advertis: 4, collaborat: 4, sponsor: 3, join: 1 },
    phrases: [[/(become|be) a partner|partner with/i, 6], [/my (business|brand|store|shop|restaurant|gym|cafe|salon)/i, 6], [/\bi (run|own|manage) an? \b|\bi have an? (business|shop|store|brand|restaurant|cafe|gym|salon|company)/i, 9]],
    answer: (c) => `We’d love to hear from you. Listing is free: you set an exclusive member offer and we send you members who are ready to spend. Apply at ${c.origin}/partners and we’ll reply within 5 working days.`,
  },
  {
    id: 'near', label: 'Find a gym deal near me',
    keys: { near: 5, nearby: 5, close: 0, area: 3, location: 3, local: 3, gym: 3, sandton: 3, rosebank: 3, durban: 3, cape: 2, town: 1, joburg: 3, johannesburg: 3, pretoria: 3, soweto: 3 },
    phrases: [[/(close to|near|around|next to) me|in my area/i, 7], [/\b(in|around|near) (pretoria|joburg|jozi|johannesburg|sandton|durban|cape town|soweto|rosebank|umhlanga|stellenbosch|centurion|midrand|gqeberha|bloemfontein|polokwane)\b/i, 5]],
    answer: (c) => c.offersLive
      ? 'Open Perks and filter by category. Location search for partner venues is coming next.'
      : 'Partners in Gauteng, the Western Cape and KZN are being signed now, plus online brands that deliver nationwide. Once they’re live, Perks will show what’s near you.',
  },
  {
    id: 'phone', label: 'Why verify my phone?',
    keys: { phone: 3, verif: 4, sms: 4, otp: 4, number: 3, cell: 3, mobile: 3, code: 1 },
    phrases: [[/verify (my )?(phone|number)/i, 6]],
    answer: (c) => (c.phoneVerified ? 'Your number is already verified, so you’re eligible for draws. ' : '') +
      'A verified South African mobile number keeps draws fair: one person, one account. It’s needed to be eligible for prizes, and we only use it for that and anything you opt into.',
  },
  {
    id: 'eligible', label: 'Who can enter?',
    keys: { eligib: 5, age: 4, old: 3, '18': 4, minor: 4, under: 2, overseas: 4, abroad: 4, outside: 3, foreign: 4, resident: 4, country: 3, australia: 3, zimbabwe: 3, uk: 3, usa: 3, namibia: 3, botswana: 3, province: 2, who: 0, enter: 2 },
    phrases: [[/who can (enter|join)/i, 6], [/how old/i, 6], [/\b(live|living|based|from) (in |overseas|abroad|outside)/i, 4], [/\bi.?m 1[0-7]\b|\b1[0-7] ?(years|yrs|year)/i, 9]],
    answer: () => 'Giveaways are open to South African residents aged 18 or over with a verified SA mobile number. Staff, partners and the auditor can’t enter. The perks portal itself is open to any adult member.',
  },
  {
    id: 'winners', label: 'How will I know if I win?',
    keys: { winner: 4, notif: 4, contact: 2, claim: 5, collect: 4, deliver: 3, announc: 3, tax: 3, know: 1, won: 5 },
    phrases: [[/if i (win|won)/i, 6], [/did i win/i, 6], [/(happens|next) (when|if|after) i (win|won)/i, 7]],
    answer: () => 'Winners are drawn live, then we contact you by email and SMS and show it in the app. You confirm your details to claim; unclaimed prizes are handled as the draw’s rules set out. Winners are only named publicly if they agree to it.',
  },
  {
    id: 'account', label: 'How do I sign in or change my email?',
    keys: { sign: 3, login: 5, log: 3, password: 5, forgot: 4, locked: 4, email: 3, account: 3, change: 2, update: 2, profile: 3, name: 1, delete: 3, close: 1 },
    phrases: [[/sign (in|up)|log ?in/i, 5], [/delete (my )?account|close (my )?account/i, 6]],
    answer: () => 'There’s no password: you sign in with a code or link sent to your email. Your details and choices live under Me. Self-service account closure arrives with payments; when you close, we anonymise your data under POPIA and keep only the draw records our auditor needs.',
  },
  {
    id: 'join', label: 'When can I join and pay?',
    keys: { join: 3, signup: 4, start: 2, launch: 4, open: 2, available: 3, eft: 4, ozow: 4, paystack: 4, method: 3, payment: 2, card: 2 },
    phrases: [[/when (can|do) (i|we) (join|pay|start)/i, 6], [/payment method/i, 6], [/open (yet|now)|are you (live|open)|launch/i, 6]],
    answer: (c) => 'Founding memberships open soon. Cards will be accepted for memberships and Instant EFT for passes. ' +
      (c.signedIn ? 'Tap “Email me when memberships open” under Me and you’ll hear first.' : 'Create your free account now and you’ll hear first.'),
  },
  {
    id: 'vitality', label: 'How is this different from Vitality?',
    keys: { vitality: 6, discovery: 6, ebucks: 5, rewards: 1, smart: 1, shopper: 1, different: 2, compar: 2 },
    answer: () => 'No medical aid, bank account or step-counting needed. You get instant access to lifestyle perks from R99 a month, plus complimentary entries into big monthly giveaways, with nothing to track.',
  },
  {
    id: 'human', label: 'Can I speak to a person?',
    keys: { human: 6, person: 5, agent: 4, support: 4, help: 2, complain: 5, complaint: 5, problem: 3, issue: 3, call: 2, speak: 4, talk: 3, contact: 3 },
    answer: () => 'The live concierge, with real people behind it, launches with our first partners. Until then I can answer questions about membership, perks, passes and giveaways.',
  },
];

export const byId = Object.fromEntries(INTENTS.map((i) => [i.id, i]));

// Keywords go through the same stemmer as questions, so "chance" matches "chances".
const KEYS = INTENTS.map((it) => Object.fromEntries(Object.entries(it.keys).map(([k, w]) => [stem(k), w])));

export function score(q: string): { id: string; s: number }[] {
  const toks = tokens(q);
  return INTENTS.map((it, n) => {
    const keys = KEYS[n];
    let s = 0;
    for (const t of toks) {
      if (keys[t] !== undefined) { s += keys[t]; continue; }
      for (const [k, w] of Object.entries(keys)) if (w > 0 && k.length >= 4 && k.length >= 5 && (t.startsWith(k) || k.startsWith(t) && t.length >= 6)) { s += w * 0.8; break; }
    }
    for (const [re, w] of it.phrases ?? []) if (re.test(q)) s += w;
    return { id: it.id, s };
  }).sort((a, b) => b.s - a.s);
}

const SMALLTALK: [RegExp, (c: Ctx) => string][] = [
  [/^\s*(hi|hey|hello|howzit|heita|sawubona|molo|aweh|good (morning|afternoon|evening))\b[\s!.?]*$/i,
    (c) => `Hey${c.firstName ? ` ${c.firstName}` : ''}. Ask me about perks, membership, passes or the next Major.`],
  [/^\s*(thanks|thank you|thx|cheers|shap|sharp|dankie|ngiyabonga)\b/i, () => 'Anytime. Enjoy the soft life.'],
];

export type Reply = { text: string; intent?: string; suggest: string[] };

/** Answer a free-text question. */
export function reply(q: string, c: Ctx): Reply {
  for (const [re, fn] of SMALLTALK) if (re.test(q)) return { text: fn(c), suggest: ['draw_when', 'price', 'prizes'] };
  const ranked = score(q);
  const [best, second] = ranked;
  const margin = best.s - (second?.s ?? 0);
  if ((best.s >= 3 && margin > 0) || (best.s >= 2 && margin >= 1.5)) {
    return { text: byId[best.id].answer(c), intent: best.id, suggest: ranked.slice(1, 4).filter((r) => r.s >= 2).map((r) => r.id) };
  }
  const near = ranked.filter((r) => r.s > 0).slice(0, 3).map((r) => r.id);
  return {
    text: near.length ? 'I’m not sure I understood. Did you mean one of these?'
      : 'I can’t answer that one yet. I know about membership, perks, passes, prizes and how the draws work.',
    suggest: near.length ? near : ['price', 'prizes', 'draw_when'],
  };
}
