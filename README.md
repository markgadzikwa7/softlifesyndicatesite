# Soft Life Syndicate

South African members' rewards club: member prices at partner brands, plus the Major (free promotional draw entries with membership). Decisions live in [`docs/technical-handoff.md`](docs/technical-handoff.md).

## Layout

| Path | What |
|---|---|
| `apps/web` | Marketing site (Astro, fully static, Cloudflare Pages) |
| `packages/db` | Supabase client, generated types, sign-in helpers (email code, profile, phone code) |
| `packages/tokens` | Design tokens (`tokens.js` → generated `tokens.css`) and self-hosted fonts |
| `supabase/migrations` | Postgres schema (Module 3), Module 1 product catalogue, sign-up RPCs. Filenames match the versions applied to Supabase |
| `supabase/tests` | End-to-end draw test (local throwaway Postgres only) |
| `tools/verify/verify.py` | Independent draw verifier shipped in every audit pack (stdlib only) |
| `scripts/check-copy.mjs` | Compliance copy check, runs after every build |
| `docs/` | Technical handoff (`technical-handoff.md`) and build specs in `docs/specs/`: partner redemption (`redemption-security.md`) and booking requests (`booking-requests.md`) |

Coming in later build steps: `apps/portal` (desktop portal + PWA), `supabase/functions` (webhooks, billing).

## Database (Supabase, project `hoicsphwlywwnrqgvtae`, eu-central-1 Frankfurt)

```bash
npm run test:db    # needs Postgres 15+ binaries; runs every migration + a full draw, then verify.py on the pack
```

The test spins up a throwaway Postgres, signs up members through `complete_profile`, verifies phones, bills them, adds passes, a refund and a free entry, freezes, draws, exports an audit pack (`scripts/export_pack.py`) and checks it with `tools/verify/verify.py`. Never point it at Supabase.

New migrations: add `supabase/migrations/<timestamp>_<name>.sql`, run `npm run test:db`, apply to Supabase, then rename the file to the version Supabase recorded and regenerate `packages/db/src/database.types.ts`.

Sign-in flow (`@sls/db`): email code → `complete_profile` (18+, province, required consents: terms, privacy, giveaway rules) → SMS code. A trigger copies a verified +27 number to `users.phone_verified_at`; only phone-verified members are entered into draws.

## Run it

```bash
nvm use            # Node 22
npm install
npm run dev        # http://localhost:4321
npm run build      # tokens → static site → copy guardrail check
```

## Deploy (Cloudflare Pages)

Connect the Git repo in Cloudflare → Workers & Pages → Create → Pages → Connect to Git, then:

- Build command: `npm run build`
- Build output directory: `apps/web/dist`
- Environment variables: `NODE_VERSION=22`, later `SITE_URL` (once the .co.za is bought) and `PUBLIC_PORTAL_URL` (once the portal exists)

Live at https://softlifesyndicate.co.za (www redirects to the apex; DNS is on Cloudflare, registrar Crazy Domains). Email sends from `mail.softlifesyndicate.co.za` via Resend.

No Pages Functions are used, so the free plan's 10 ms CPU limit never applies. Security headers are in `apps/web/public/_headers`.

## Design tokens

Edit `packages/tokens/tokens.js`, never `tokens.css` (it is generated). Both the site and the future portal import `@sls/tokens/tokens.css` and `@sls/tokens/fonts.css`. Fonts are Source Serif 4 and Instrument Sans, self-hosted via Fontsource, as free stand-ins for Untitled Serif and Messina Sans.

The SLS monogram lives in `apps/web/src/components/Logo.astro` and `public/favicon.svg`, copied verbatim from the brand file (viewBox `330 380 595 460`). Never redraw it.

## Compliance guardrails

`npm run build` fails if a built page uses gambling vocabulary, prices an entry, calls the product a lottery (except the FAQ denial), or is missing the draw footer or the free entry link. Partner names stay as `[placeholders]` until deals are signed. Legal pages are drafts until the attorney signs off.
