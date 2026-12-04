# Soft Life Syndicate: Technical Handoff (v1, 27 Nov 2026)

Start here when starting the technical build. This doc summarises the decisions made in the brand and product chat, so the build chat doesn't need to repeat them.

## 1. What we're building
Three surfaces share one backend.
- **Marketing website.** Popcorn-style layout. Prototype: https://claude.ai/artifact/7oqCzMy1GadqUexkZ7deJB
- **Desktop member portal.** Tabs for Home, Perks, The Major and Membership, plus a Concierge drawer. Prototype: https://claude.ai/artifact/GJfiR3oSrhVnTn99nvyUYT
- **Mobile member app.** An installable PWA (not a native App Store app). It uses a Sumeria-style floating bottom nav (Home, Perks, Major, Me) with a separate round Concierge button. Prototype: https://claude.ai/artifact/HJXq95SDP59Di8rcjZENRf

The style guide (colours, monogram lockups and crests) is at https://claude.ai/artifact/GKR9i99x4zEzr6hH7fQSJY. The logo is the supplied SLS monogram SVG (viewBox crop 330 380 595 460). Never redraw it.

## 2. Design tokens
- **Colours:**
  - bg #F4F0E8
  - text #2A2B27
  - muted #6A6B64
  - club green #1B2E22, used for CTAs and dark cards
  - bone #F2EDE3
  - sky gradient #E3EAF0 → #EEF1F2
  - peach #F6E3CF
  - savings #0E7A4C on light, #2FD08A on dark
  - brass #B8955A, for hairlines only
- **Type** follows Popcorn's system, using free stand-ins:
  - Popcorn uses Untitled Serif and Messina Sans, both paid fonts.
  - Headlines: Source Serif 4 at weight 400 with -0.025em tracking. Hero 88px, sections 64px.
  - UI: Instrument Sans at weight 500.
  - Self-host the fonts.
- **Components:**
  - pill buttons
  - 28–32px rounded cards
  - gradient cards with a white inner tile
  - grey icon bubbles
  - serif FAQ accordion
  - bottom sheets (mobile)
  - right drawer (desktop)
  - frosted-glass wallet switcher

## 3. Stack (cheapest that still looks premium)
- **Front end:** static build on Cloudflare Pages. Static requests are free and unlimited. Use Astro for the marketing site and a Svelte or React SPA for the portal and PWA. Do no server rendering on Cloudflare: the free plan allows only 10 ms of CPU per function call.
- **Backend:** Supabase (Postgres, Auth, Storage, Edge Functions, pg_cron).
  - Region: EU (London or Frankfurt), because Supabase has no SA region. The overseas data transfer needs POPIA s72 sign-off from the attorney.
  - Plan: Free tier during the build. Pro (US$25/mo) from launch, because free projects pause after 7 days.
- **Payments:** Paystack for cards: store the card authorization once, then charge it from our own billing scheduler (not Paystack Subscriptions). Fees are 2.9% + R1 excl. VAT, about R4.45 on a R99 debit.
  - Passes: Ozow Instant EFT. Through Paystack it costs 2%; Ozow direct may be 0% for the first 12 months (per Module 1).
- **Schema:** `supabase/migrations/20261103000000_initial_schema.sql` (project copy: `module-3/schema.sql`). It includes RLS policies, the hash-chained entry ledger, freeze/draw functions, and the separation between subscription_entries and one_off_pass_entries.
- **Draw verifier:** `tools/verify/verify.py` (project copy: `module-3/verify.py`).

## 4. Accounts (decided, pending Mark's confirmation)
- **Sign-in:** email one-time code or magic link through Supabase Auth, plus phone verification by one-time code. A verified phone is required for draw eligibility (`users.phone_verified_at`).
- **Sign-up fields:** name, date of birth (18+ enforced by a DB constraint), province.
- **Consents:** granular and versioned in the `consents` table: terms, privacy, giveaway_rules, marketing_email/sms/whatsapp, winner_publicity, partner_lead_share.
- **Integrity:**
  - one live membership per user (unique index)
  - `card_fingerprint` used for multi-account detection
  - `is_excluded_person` for staff, partners and the auditor
  - `fraud_flag`
- **Erasure:** anonymise (`deleted_at`) rather than delete rows, so draw records stay auditable for 3+ years.
- **Staff:** roles admin, ops, finance, auditor, partner_manager. Require MFA, and log every staff action in `admin_audit_log`.

## 5. Membership billing (decided, pending confirmation)
- **Tiers:** R99, R249 and R499 a month. Annual plans cost 10× monthly.
- **Billing anchor:** everyone is debited on the 25th (payday). The first month is pro-rated, then the member joins the 25th cycle.
- **Retries:** the scheduler (pg_cron) creates invoices, charges the stored Paystack authorization, and retries soft declines on the 26th, 28th and 1st. Hard declines trigger a card-update nudge.
- **Grace:** 7 days, with perks and streak kept. If the payment isn't recovered, the membership pauses, that month's entries are forfeited, and the streak drops by 3 on return (Module 1).
- **Tier changes:** upgrades apply immediately and charge the pro-rated difference. Downgrades and cancellations take effect at the end of the paid period (`cancel_at_period_end`).
- **Annual refunds:** none after 14 days. The CPA position needs attorney confirmation.
- **Passes:** paid once by Ozow and bound to one giveaway. Access expires automatically.
- **Webhooks:** Paystack and Ozow → a Supabase Edge Function. Verify signatures, and make processing idempotent using `webhook_events`.

## 6. Build order
1. Repo and design tokens, then the static marketing site on Cloudflare
2. Supabase project, running schema.sql, and auth (email code + phone OTP)
3. Portal and PWA screens reading real data through RLS
4. Paystack card storage, the billing scheduler, dunning and webhooks
5. Pass checkout with Ozow
6. Partner offers and the code pool (`claim_offer_code`), built to `docs/specs/redemption-security.md` (rails A-D) and `docs/specs/booking-requests.md` (rail E: in-app booking requests for hotels, restaurants, spas and classes, with one-click partner accept/decline and a post-stay check)
7. Draw freeze/run plus the public verification page and verify.py pack export
8. PWA install, notifications and the admin console

## 6a. Partner data rule (decided 1 Dec 2026)
- Only SLS knows which member viewed, revealed, requested or redeemed what.
- Partner-facing views, pages, reports, exports and webhooks carry no `user_id`, name or contact: totals and code-level status only (code, dates, nights or amount, status).
- The one exception is a booking request, where the member ticks consent to share their own name and contact with that partner for that booking.

## 7. Compliance guardrails (always)
- Never price an entry.
- Show the draw footer on every draw surface.
- Keep the free entry route.
- Keep entries separate from tier pricing.
- Show only confirmed savings.
- Use placeholder partner names until deals are signed.
- Use no gambling vocabulary.

## 8. Open items
- Confirm the three account and billing decisions above.
- Attorney: POPIA cross-border transfer; annual refund policy; s36 entry allocation (from Module 1).
- Banking route (SA co-director or a trip to SA). This blocks a live Paystack account.
- Domain purchase (.co.za).
