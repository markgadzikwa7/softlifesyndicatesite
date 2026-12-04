# Soft Life Syndicate: Booking Requests (Reservation Rail) Spec v0.1, 1 Dec 2026 (adopted for build step 6)

Status: adopted by Mark, 1 Dec 2026. Build it into step 6. Extends `redemption-security-spec.md` (build step 6) with a fifth rail for partners where a member books a date: hotels, lodges, spas, restaurants, classes.

## Why
- Today a member reveals a code and books on the partner's own site or email. SLS then only knows "code revealed". Stay dates, nights and value exist only if the partner tells us.
- The partner view (Coghlan deck slide 6) shows stay dates and nights, so the product must capture them.
- Full integration with each partner's booking engine or PMS is out: every partner runs a different system.
- SLS taking payment and confirming rooms is also out: that makes SLS a travel agent (payment liability, refunds, chargebacks).

## Decision: SLS captures the request, the partner owns the booking
SLS records dates at request time and gets confirmation by one-click links. The partner keeps its own booking system, its pricing and the payment.

### Member flow
1. Reveal code (existing `claim_offer_code`).
2. "Request a stay" form: check-in, check-out, guests, room preference, optional note.
3. Consent tick, per request: "Share my name, email and phone with [Partner] for this booking." This is the only point a partner learns who the member is. The member is sending their own details for their own booking.
4. SLS emails the partner's booking address and confirms to the member: "Request sent. [Partner] confirms within 48 hours."
5. The partner accepts and contacts the member to take payment their usual way.

### Partner flow (no login needed)
- The email carries signed one-click links: **Accept** / **Suggest other dates** / **Decline**.
- Accept opens a small page with optional fields: their booking reference and the total.
- The day after check-out, an automatic email asks: **Stayed** / **No-show** / **Cancelled**. "Stayed" writes the `redemptions` row (confirmed saving).
- **Fallback for direct bookings:** if a member books on the partner's site quoting the code, the partner enters code + dates in the partner view ("Check code" then "Add booking"). This creates the same record with `source = 'partner_entered'`.

### Timers (pg_cron, hourly)
- No partner response in 24h: reminder to partner.
- No response in 72h: request expires. The member is told to book direct quoting the code, which stays valid.
- Check-out + 1 day: stay-check email to partner. No answer in 7 days: one reminder, then mark `unconfirmed`. Unconfirmed is never counted as a saving.

## Data model (Supabase)
- `booking_requests`
  - `id`, `offer_id`, `partner_id`, `user_id`, `code_id`
  - `check_in date`, `check_out date`, `nights` (generated), `guests`, `room_pref`, `note`
  - `status` enum: requested | accepted | alt_offered | declined | expired | cancelled | stayed | no_show | unconfirmed
  - `source` enum: app_request | partner_entered
  - `share_consent_at`, `partner_ref`, `total_cents`, `currency`
  - `responded_at`, `created_at`, `updated_at`
  - Every status change is also written to the append-only event log (3+ years).
- `partner_action_tokens`
  - `token_hash`, `booking_request_id`, `action`, `expires_at`, `used_at`
  - Tokens are HMAC-signed, single-use and short-lived: 7 days for accept/decline, 14 days for stay check.
- `offer_type` enum gains `reservation_request`.
- Partner dashboard view `partner_bookings`: code, dates, nights, status, total. **No `user_id`, name or contact.** The member's details exist only in the one booking email the member consented to.
- RLS:
  - members read their own requests
  - partner roles read `partner_bookings` only
  - all writes go through edge functions

## Functions (Supabase Edge Functions, Deno)
- `create_booking_request`:
  - checks active access and that the code belongs to the member and is unredeemed
  - validates dates (future, max 30 nights) and rate-limits to 3 open requests per member
  - inserts the request and sends two emails via Resend
- `partner_action`: verifies the token, applies the status change, notifies the member.
- `booking_timers`: called hourly by pg_cron through pg_net. It sends reminders, expiries and stay checks.
- `partner_add_booking` (partner portal, MFA): the fallback for direct bookings.

## Free-plan fit (checked 1 Dec 2026)
- **Supabase Free:**
  - 500,000 edge function invocations a month and 500 MB database. This flow uses a handful of calls per booking.
  - **Risk:** free projects pause after a week of low activity. The hourly cron keeps the database busy, but Supabase doesn't guarantee that prevents pausing.
  - The budget already includes 2 months of Pro (R820) for launch. Upgrade before doors open on 25 Jan.
- **Resend Free:**
  - 3,000 emails a month, capped at 100 a day, and received emails count too.
  - A booking uses about 4-6 emails, which share the cap with sign-in and waitlist emails. That allows roughly 15-20 bookings a day at most.
  - Move to Resend Pro ($20/mo) when daily sends regularly pass ~60.
- **Cloudflare Pages:** the request form and partner action pages are static pages calling the edge functions. No extra cost.

## Generalises to other partners
- **Restaurants and spas:** the same request with date, time and party size. "Stayed" becomes "Visited".
- **Gyms and classes:** date and time slot.
- **Retail:** not used (rails A-D).

## Deck impact (Coghlan)
- Slide 5, phone 3: "Request my stay" (dates) instead of only "quote the code".
- Slide 10, step 2: request in the app, or book direct quoting the code; Coghlan confirms with one click.
- Slide 6 stays as is: dates, nights and status are now real data.
