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

- The synthetic demo data is inserted automatically on the first API call. "Découvrir la démo" on the welcome screen resets it (`POST /api/client/reset`).
- All screens read and write Neon through `app/api/*`; nothing is kept in the browser. Without `DATABASE_URL` the app shows "Serveur indisponible".
- Card payments (installments, down payments, top-ups) are real **Chargily Pay V2** checkouts (EDAHABIA / CIB), in test mode with a `test_sk_` key. On a deployed HTTPS URL set `APP_URL` so Chargily also calls the signed webhook `/api/webhooks/chargily`.
- **Cashier side:** `http://localhost:3000/caisse` (fictional store "Boutique Nour", no login). Manage the product list, pick a product → "Continuer vers le paiement" shows a QR. On the client side, the **Scanner** tab reads it with the camera (HTTPS or localhost only) or accepts the reference typed by hand (`QV-…`); the client picks 3/4/5 months, consents, pays the down payment, and the cashier screen updates live.
- API and schema: `docs/contracts.md`. Demo login: phone `555000021` (no SMS verification step).

## Data & third parties
- **All data is synthetic**: fictional client "Amina Benali" and 12 fictional partner stores placed at approximate neighbourhood centres of Alger. No real people, companies or phone numbers.
- The demo client account and the 12 partner stores are synthetic (hackathon rule: no real personal or company data). Real partner stores would be added from the merchant side once signed.
- Map: [Leaflet](https://leafletjs.com) + [react-leaflet](https://react-leaflet.js.org), tiles © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (needs internet; the store list works offline). The user's location is requested only on "Autour de moi" and stays on the phone; distances are computed in the browser.
- Database: Neon Postgres via `@neondatabase/serverless` + Drizzle ORM.
- QR: [qrcode](https://github.com/soldair/node-qrcode) (generate, cashier) and [jsQR](https://github.com/cozmo/jsQR) (decode camera frames, client). The camera starts only when the client taps "Ouvrir la caméra"; frames are decoded in the browser and never uploaded.
- Payments: [Chargily Pay V2](https://dev.chargily.com/pay-v2) REST API (no SDK dependency).

## AI coding tools
Built with Claude Code (Anthropic) assistance; the team reviews and commits every change.
