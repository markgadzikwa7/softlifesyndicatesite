# Soft Life Syndicate: Secure Codes, Links and Barcodes (Partner Redemption Spec v1.2, 1 Dec 2026)

This covers build step 6 (partner offers and the code pool). Read it alongside `docs/technical-handoff.md` and `docs/specs/booking-requests.md` (the reservation rail, E).

**Rule:** treat every code like cash. Each code is unique, single-use, bound to one member, short-lived, revealed only to a member with active access, and logged at every step. Savings only count as "confirmed" when a partner-side signal confirms the purchase.

**Member identity rule (Mark, 1 Dec 2026):** SLS alone keeps which specific member viewed, revealed or redeemed what. Partners never see member names or any member identifier: only aggregates, code-level status (code, date, nights or amount, status) and a valid/used check. The member gives their own details to the partner only when they book or pay, as any customer would.

## 1. Four integration rails (the partner picks one at onboarding)

| Rail | For | How the member buys | How we confirm the saving | Partner effort |
|---|---|---|---|---|
| **A. Connected store** | Brands on Shopify or WooCommerce | We create a unique single-use code in their store through their API, then open an auto-apply link. Shopify: `store.com/discount/CODE?redirect=/collections/x`. WooCommerce: coupon via REST API (batch create ≤100 per call); auto-apply needs a URL-coupon plugin or our small plugin | Their order webhook reports which code was used and the order value | Install our app/plugin, about 30 min |
| **B. Code pool** | Larger retailers and anyone with their own coupon or POS engine | The partner uploads single-use codes from their own system (CSV or API). We give one to each member and show it as text plus the barcode format their POS scans (Code 128 / EAN-13 / QR) | Monthly redemption report (CSV or API) matched on code | Export codes, about 1 hr |
| **C. Tracked link** | Brands on affiliate networks (e.g. AdMarula, OfferForge, Impact) or with their own tracking | Signed outbound link carrying our `click_id` as the network sub-ID | Network postback or report on `click_id` | Approve us as a publisher |
| **D. In-store pass** | Gyms, boutiques, restaurants, salons: no e-commerce needed | The member shows a **rotating QR + barcode in the SLS app/portal** (no Wallet pass for now, see section 11). Staff scan it with any phone camera, a verification page opens, staff tap Redeem and enter the bill amount | The staff-entered bill amount | Add staff PINs, about 15 min |

Static shared codes (one code for everyone) are allowed only as a last resort. They leak to coupon sites, so rotate them monthly. Prefer A, B or D.

## 2. Code generation and reveal
- **Generation:**
  - Use a CSPRNG and the Crockford Base32 alphabet (no 0/O/1/I/L).
  - At least 10 random characters (≈50 bits) plus a check character.
  - Format: `SLS-<PARTNER3>-XXXXX-XXXXX`, or the partner's own format on rail B.
- **Storage:**
  - Hold codes encrypted at rest (Supabase Vault/pgsodium).
  - Members see only codes assigned to them (RLS already does this).
  - A code never appears in page HTML before it is revealed.
- **Reveal** happens only through a server function (extends `claim_offer_code`), which:
  1. checks `has_portal_access`
  2. applies the per-offer member limit and a rate limit (e.g. 20 reveals per hour per member)
  3. assigns the code atomically (`for update skip locked`)
  4. logs `offer_events.reveal` with device/session
  5. returns the code once
- **Lifecycle:**
  - Assigned codes expire (default 30 days).
  - A revealed code is never reassigned. Unused ones are voided, not recycled.
  - When membership lapses or a chargeback happens, unredeemed codes are voided (and disabled through the platform API on rail A).

## 3. Secure links (all outbound traffic)
- Every brand link goes through our redirector: `go.softlifesyndicate.co.za/o/<offer>?t=<token>`.
  - Use a Cloudflare Worker or a Supabase Edge Function.
- **Token:** HMAC-signed, bound to member and offer, expires in 15 minutes, and single-use if the link carries a code.
- **Server checks:** active access, then a 302 redirect to a destination taken **only from the partner's allowlisted domains** (no open redirect).
  - Append `click_id` (and UTM tags) to the destination. The `click_id` is random and never maps to a member outside SLS.
- **Privacy:**
  - Never put personal data in a URL.
  - Use `Referrer-Policy: no-referrer`.
  - Log the click before redirecting.

## 4. In-store rotating pass (rail D)
- **Secret:** one per member per partner, held in Vault.
- **Token:** TOTP-style (RFC 6238), a 30-second step, HMAC-SHA256, with ±1 step accepted. A screenshot is useless within a minute.
- **Display:** shown inside the SLS app/portal only: a QR code (URL to the verification page plus the token) and a Code 128 barcode of the same short token, plus a 6-digit fallback code for typing.
- **Partner verification page:**
  - The staff member is already signed in on a location device (a PIN or a magic link per location).
  - It shows ✓/✗, the offer and the member's tier only. **No name or member identifier** (POPIA; member identity stays with SLS). The live rotating token in the member's own signed-in app is the proof of membership.
  - Staff enter the bill amount and tap Redeem, which writes a `redemptions` row.
- **Anti-abuse:** one redemption per token window, per-day limits per member per partner, and verify calls are rate-limited per location.

## 5. Partner security
- **Partner portal:** logins with MFA; staff PINs scoped per location; roles owner, manager, staff.
- **API keys:** scoped per partner, stored hashed, shown once, rotatable. Separate test and live keys.
- **Webhooks:**
  - Outbound (to partners) are signed `HMAC-SHA256(timestamp.body)` with replay protection (5-minute window). Payloads carry code, offer, status and amounts, never member data.
  - Inbound (Shopify, Woo, networks) are signature-verified and stored in `webhook_events` (idempotent).
- **POPIA:**
  - Partners see aggregates and code-level status only (code, date, nights or amount, status). No member names or IDs in the portal, verification page, reports, exports or webhooks.
  - Which member viewed, revealed or redeemed what is held only by SLS (`offer_events`, `redemptions.user_id`), behind RLS.
  - Lead sharing needs `partner_lead_share` consent.
  - The operator agreement (`partners.operator_agreement_at`) must be signed before go-live.

## 6. Fraud and leak monitoring
- Unique codes make any leak traceable to one member (SLS-side only). Suspend the account and void their codes.
- Alerts for:
  - redemption without a reveal
  - redemption after membership ended
  - reveal velocity spikes
  - shared card fingerprints
  - one member redeeming at the same partner across many locations in a short window
- Weekly checks of public coupon sites for SLS codes on any static-code offers.
- Every reveal, click, verify and redeem is written to an append-only log, kept for 3+ years.

## 7. "Confirmed savings" (feeds the member dashboard)
- A saving counts only from:
  - rail A order webhooks
  - rail B reports
  - rail C postbacks
  - rail D staff-entered amounts
- Reveals and clicks never count as savings. A redemption stays "awaiting partner confirmation" until one of these arrives.

## 8. Schema additions (migration for step 6)
- `partners.integration_rail` (enum A/B/C/D) and `partner_platform` (shopify/woocommerce/other), plus `allowed_domains text[]`.
- `partner_locations` (address, staff PIN hash, rate limits) and `partner_users` (portal roles, MFA required).
- `partner_api_keys` (hashed key, scope, test/live, last_used_at, revoked_at).
- `offer_codes` add: `source` (generated|uploaded|platform), `barcode_format`, `expires_at`, `revealed_at`, `voided_at`, `platform_code_id`.
- `member_offer_secrets` (TOTP secret reference in Vault).
- `redemptions`: the single source of confirmed savings:
  - `offer_id`, `user_id`, `code_id` / `click_id` / `token_step`
  - `location_id`, `order_ref`, `amount_cents`, `saving_cents`
  - `status` (pending|confirmed|reversed), `confirmed_via` (webhook|report|postback|staff)
- `outbound_links` (token hash, member, offer, expires_at, used_at).
- `offer_type` enum extended: `platform_code`, `pool_code`, `tracked_link`, `in_store_pass` (keep the existing values for compatibility).
- **Partner-facing views** (`partner_code_status`, `partner_offer_stats`) expose no `user_id` or member columns; partner roles read only these views, never the base tables.

## 9. Brand onboarding checklist (B2B pitch: "live in under an hour")
1. Choose a rail (we recommend one based on their stack).
2. Sign the partner agreement and the POPIA operator agreement.
3. Set the offer: discount, exclusions, tier eligibility, monthly cap, expiry.
4. Connect: install the app/plugin (A), upload the pool (B), approve us on their network (C), or add locations and staff PINs (D).
5. Test end to end with a sandbox member: reveal → buy → confirmation.
6. Go live. The partner dashboard shows reveals, clicks, redemptions and confirmed sales (aggregated), plus code-level status with no member identity.
7. Monthly report, offer refresh and code-pool top-up alerts.

## 10. Build order inside step 6
1. Schema migration and RLS.
2. Reveal function hardening and rate limits.
3. Redirector (rail C and the base for A).
4. In-store pass and verification page (rail D). This is the fastest way to sign the first local partners.
5. CSV pool upload (B).
6. Shopify app and WooCommerce plugin (A).
7. Partner portal and fraud alerts.

## 11. Parked (not in step 6)
- **Apple Wallet / Google Wallet membership card.** Parked by Mark on 30 Nov 2026. Do not build it until we have signed partners whose tills scan barcodes at checkout (rail B partners with POS scanning, or rail D partners asking for it).
  - Why it waits: a Wallet pass only earns its keep when a cashier scans it. Before then the in-app pass does the same job at no extra cost or upkeep (Apple developer account US$99/yr, pass signing certificates, Google Wallet issuer approval, push updates).
  - Trigger to revisit: the first 2-3 signed partners with barcode scanning at checkout.
  - Design note for later: a Wallet barcode can't rotate every 30 seconds without push updates, so a Wallet card would carry a static member ID that staff verify on the rail D page. It must never carry a redeemable code on its own.
  - Nothing in the step 6 schema needs to change now. The `barcode_format` and `member_offer_secrets` fields already leave room for it.
