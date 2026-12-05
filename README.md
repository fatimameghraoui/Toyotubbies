# Toytubbies Kodikos Kit
Copy everything (including hidden folders .claude and .github) into the root of your project repo.
- CLAUDE.md: shared context. Fill the TODOs at kickoff.
- .claude/skills/: hackathon-sprint, idea-scoring, mvp-scope, api-contracts, ai-feature, ui-polish, git-team-flow, deploy-fast, demo-pitch
- .github/copilot-instructions.md: Copilot rules
- docs/: contracts and demo script templates
- TIPS_TO_WIN.md: strategy

## Run locally

```bash
npm install
cp .env.example .env.local   # DATABASE_URL (Neon) + CHARGILY_SECRET_KEY (Chargily test key)
npm run db:push              # creates the tables on Neon (Drizzle, lib/db/schema.ts)
npm run dev                  # http://localhost:3000/client-side
```

- The synthetic demo data is inserted on the first API call only when `SEED_DEMO_DATA=true` (off by default, so a demo never writes seed rows by surprise). "Découvrir la démo" on the welcome screen resets it (`POST /api/client/reset`).
- All screens read and write Neon through `app/api/*`; nothing is kept in the browser. Without `DATABASE_URL` the app shows "Serveur indisponible".
- Card payments (installments, down payments, top-ups) are real **Chargily Pay V2** checkouts (EDAHABIA / CIB), in test mode with a `test_sk_` key. On a deployed HTTPS URL set `APP_URL` so Chargily also calls the signed webhook `/api/webhooks/chargily`.
- **Cashier side:** `http://localhost:3000/caisse` (fictional store "Boutique Nour", no login). Manage the product list, pick a product → "Continuer vers le paiement" shows a QR. On the client side, the **Scanner** tab reads it with the camera (HTTPS or localhost only) or accepts the reference typed by hand (`QV-…`); the client picks 3/4/5 months, consents, pays the down payment, and the cashier screen updates live.
- **CEO console:** `http://localhost:3000/admin` — live indicators from Neon (volume, estimated revenue with an editable merchant-commission assumption, outstanding, share overdue, cashier→sale funnel, per-store table, card payments) and two human actions: send an in-app reminder for a late installment, mark a client request as handled. No login yet (hackathon rule: no custom auth) — protect it before any real data.
- **Merchant expansion engine:** `http://localhost:3000/admin/expansion` — where to sign the next partner store. Map of Alger with the potential of each 250 m zone, current partners and the ranked opportunities; editable assumptions (commission, partnership length, visit cost, purchases per client) re-rank the list live; CSV export and a route link for the field team. It is a deterministic geospatial model in PostGIS, **not AI**: exact maths over our own data, each figure explained on the page. Refresh the grid with `node --env-file=.env.local scripts/score-grid.ts` (needs `db/migrations/0001` and `0002`).
- **Installable apps (PWA):** the client app (`/client-side`, icon "Q.") and the cashier app (`/caisse`, icon "Q CAISSE") each have their own manifest (`public/pwa/*.webmanifest`) and can be installed side by side from Chrome/Edge (menu → "Installer l'application", or the "Installer" button in the cashier header / client profile) or on iPhone via Safari → Partager → "Sur l'écran d'accueil". Installation needs HTTPS (or localhost). `public/sw.js` only caches build assets and icons; pages, balances and payments are always fetched live, and a branded offline page is shown when the network is down. The service worker is registered in production builds only.
- API and schema: `docs/contracts.md`. Demo login: phone `555000021` (no SMS verification step).
- **Accounts:** finishing sign-up creates a new, empty account (0 DA, no plan, 20 000 DA cap) and the browser keeps it in a cookie; "J’ai déjà un compte" opens the account of a phone number; "Découvrir la démo" switches back to the demo client. Use a fictional name: only name, phone and wilaya are stored, and Profil → "Supprimer mon compte" deletes the account and all its data. Needs migration `db/migrations/0003_clients_location_optional.sql`.

## Data & third parties
- **All data is synthetic**: fictional client "Amina Benali" and 12 fictional partner stores placed at approximate neighbourhood centres of Alger. No real people, companies or phone numbers.
- The demo client account and the 12 partner stores are synthetic (hackathon rule: no real personal or company data). Real partner stores would be added from the merchant side once signed.
- Map: [Leaflet](https://leafletjs.com) + [react-leaflet](https://react-leaflet.js.org), tiles © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (needs internet; the store list works offline). The user's location is requested only on "Autour de moi" and stays on the phone; distances are computed in the browser.
- Database: Neon Postgres via `@neondatabase/serverless` + Drizzle ORM.
- QR: [qrcode](https://github.com/soldair/node-qrcode) (generate, cashier) and [jsQR](https://github.com/cozmo/jsQR) (decode camera frames, client). The camera starts only when the client taps "Ouvrir la caméra"; frames are decoded in the browser and never uploaded.
- Payments: [Chargily Pay V2](https://dev.chargily.com/pay-v2) REST API (no SDK dependency).

## AI coding tools
Built with Claude Code (Anthropic) assistance; the team reviews and commits every change.
