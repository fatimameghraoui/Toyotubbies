# API & Data Contracts — Qist (client side + cashier side)

All data is **synthetic** (fictional client, fictional partner stores placed at approximate
neighbourhood centres of Alger). No custom auth: the demo uses a single client id `demo-amina`.
Card payments are **real Chargily Pay V2 checkouts** (test mode until a live key is set). Dates use the real
current date in Africa/Algiers (`todayIso()`). Data lives only in Neon; the browser keeps no copy.

## Entities / Schema (Postgres on Neon, Drizzle — `lib/db/schema.ts`)

| Table | Columns | Notes |
|---|---|---|
| `clients` | `id` pk, `first_name`, `last_name`, `phone_digits`, `wilaya`, `level_cap_da` int, `balance_da` int, `frozen` bool, `lat`, `lng` | demo home position (Alger Centre) |
| `partner_stores` | `id` pk, `name`, `category`, `address`, `commune`, `wilaya`, `lat`, `lng`, `opening_hours`, `max_basket_da` int | merchants accepting Qist |
| `plans` | `id` pk (`QI-xxxx`), `client_id` fk, `store_id` fk, `product`, `total_da`, `months`, `created_on` date | |
| `installments` | `id` pk (`<plan>-<index>`), `plan_id` fk, `idx` (0 = acompte), `due_date` date, `amount_da`, `paid_on` date null, `method` null | |
| `transactions` | `id` pk, `client_id` fk, `date`, `title`, `detail`, `amount_da` (signed), `type` purchase/installment/topup/refund | |
| `notifications` | `id` pk, `client_id` fk, `group` today/week, `kind`, `icon`, `title`, `body`, `time_label`, `href`, `read` bool | |
| `payments` | `id` pk, `client_id` fk, `kind` installment/topup, `installment_id` fk null, `amount_da`, `method` EDAHABIA/CIB, `provider` chargily, `livemode`, `checkout_id` unique, `checkout_url`, `status` pending/paid/failed/canceled, `created_at`, `paid_at` | settled once (atomic SQL) |
| `products` | `id` pk, `store_id` fk, `name`, `category`, `price_da` int, `stock` int, `active` bool, `created_at`, `updated_at` | cashier catalogue (seeded for Boutique Nour) |
| `sales` | `id` pk (`QV-XXXXXX`, the QR reference), `store_id` fk, `product_id` fk null, `product_name`, `price_da`, `status` pending/opened/accepted/canceled/expired, `client_id` null, `plan_id` null (`QI-XXXXXX`), `months` null, `created_at`, `expires_at` (+30 min), `opened_at`, `accepted_at` | one product per sale; name/price copied so history never changes |
| `support_requests` (status `ouverte`/`traitée`, set from `/admin`) | `id` serial, `client_id` fk, `kind` review/contest/deletion, `status` (`ouverte`), `created_at` | unique (client, kind); a human handles them |

Amounts are integer DA. Business rules live in `lib/client-side/ledger.ts` and are enforced **server-side**:
- no new plan while an installment is late, the card is frozen, or the financed amount exceeds the remaining cap (level 1 = 20 000 DA);
- down payment 25 %, then equal monthly installments; 0 fee for the client;
- paying from the Qist balance requires enough balance.

## Endpoints (Next.js route handlers, `app/api/*`)

| Method | Path | Request | Response | Errors |
|---|---|---|---|---|
| GET | `/api/client/state` | — | `ClientState` of the current client (incl. `profile`) | 404 `account_not_found`, 503 `db_unavailable` |
| POST | `/api/client/reset` | — | `ClientState` (demo story restarted, browser switched to the demo client) | 503 |
| POST | `/api/client/signup` | `{ firstName, lastName, phoneDigits, wilaya }` | `ClientState` of the new empty account (0 DA, no plan, 20 000 DA cap); sets cookie `qist_client` | 400 `invalid_name` / `invalid_phone` / `invalid_wilaya`, 409 `phone_taken` |
| POST | `/api/client/login` | `{ phoneDigits }` | `ClientState` of that account; sets cookie | 400, 404 `no_account` |
| DELETE | `/api/client/account` | — | `{ deleted: true }` (account and all its rows; cookie cleared) | 409 `demo_account` |

**Current client:** every `/api/client/*` and `/api/client/offers/*` call acts on the client whose id is in the httpOnly cookie `qist_client` (`lib/server/session.ts`); no cookie = the demo client `demo-amina`. No password or SMS code (hackathon rule: no custom auth) — replace with a prebuilt auth provider + OTP before real users. Sign-up stores only name, phone and wilaya; `lat`/`lng` stay NULL (migration `0003`), so new accounts are not counted by the expansion engine.
| POST | `/api/client/installments/:id/pay` | — (pays from the Qist balance) | `ClientState` | 404 `not_found`, 409 `already_paid`, 409 `insufficient_balance` |
| POST | `/api/client/payments` | `{ kind: "installment", installmentId, method: "EDAHABIA"\|"CIB" }` or `{ kind: "topup", amountDa, method }` | `{ paymentId, checkoutUrl }` → redirect to Chargily | 400, 404, 409, 502 `provider_error`, 503 `payments_not_configured` |
| GET | `/api/client/payments/:id` | — | `{ id, status, kind, amountDa, next }` (asks Chargily while pending, settles if paid) | 404 |
| POST | `/api/webhooks/chargily` | Chargily event, header `signature` = hex HMAC-SHA256(raw body, secret key) | `{ received: true }` | 403 `invalid_signature` |
| GET | `/api/client/offers/:code` | — (client scanned the QR; marks the sale `opened`) | `OfferView` | 404 `not_found` |
| POST | `/api/client/offers/:code/accept` | `{ months: 3\|4\|5, consent: true }` | `{ planId, downPaymentInstallmentId }` (plan created, stock −1, down payment due now → `/payer`) | 400 `consent_required` / `invalid_months`, 409 `late_installment` / `card_frozen` / `cap_exceeded` / `already_accepted` / `sale_canceled` / `sale_expired` / `out_of_stock` |
| GET | `/api/admin/overview` | — | `AdminOverview` (KPIs, 14-day series, funnel, repayment, stores, late installments, requests, last payments — `lib/admin/types.ts`) | 503 |
| POST | `/api/admin/reminders` | `{ installmentId }` | `{ sent: true }` (in-app notification `rem-<installment>-<date>`) | 404, 409 `already_paid` / `not_late` / `already_reminded` |
| PATCH | `/api/admin/requests/:id` | `{ status: "ouverte" \| "traitée" }` | `{ id, status }` | 400 `invalid_status`, 404 |
| GET | `/api/admin/expansion` | query, all optional: `category`, `commissionPct`, `partnershipMonths`, `visitCostDa`, `plansPerClientMonth` | `ExpansionResult` (`lib/expansion/types.ts`): top 12 distinct opportunities, heat cells, partners, totals. Read-only; bad or out-of-range values fall back to `lib/business.ts` | 503 |
| GET | `/api/caisse/products` | — | `{ store: StoreInfo, products: Product[] }` | 503 |
| POST | `/api/caisse/products` | `{ name, category, priceDa, stock }` | `Product` | 400 `invalid_name` / `invalid_category` / `invalid_price` (1 000 DA … store max basket) / `invalid_stock` |
| PATCH | `/api/caisse/products/:id` | any of `{ name, category, priceDa, stock, active }` | `Product` | 400, 404 |
| DELETE | `/api/caisse/products/:id` | — | `{ deleted: true }` | 404 |
| GET | `/api/caisse/sales` | — | `{ store, sales: SaleView[] }` (50 latest) | |
| POST | `/api/caisse/sales` | `{ productId?, productName, priceDa }` | `SaleView` (status `pending`, QR valid 30 min) | 400, 404, 409 `product_archived` / `out_of_stock` |
| GET | `/api/caisse/sales/:code` | — | `SaleView` — status `pending → opened → accepted → paid` (paid = down payment settled) | 404 |
| POST | `/api/caisse/sales/:code/cancel` | — ("Modifier l’offre") | `SaleView` | 409 `not_cancelable` |
| POST | `/api/client/freeze` | `{ frozen: boolean }` | `ClientState` | |
| POST | `/api/client/requests` | `{ kind: "review" \| "contest" \| "deletion" }` | `ClientState` | 400 `invalid_kind` |
| POST | `/api/client/notifications/read` | `{ ids: string[] }` | `ClientState` | |
| GET | `/api/stores?lat=&lng=&category=&q=` | query | `{ stores: StoreWithDistance[] }` sorted by distance | 503 |

Errors: `{ error: string, message: string }`.

```ts
type ClientState = {
  balanceDa: number; frozen: boolean;
  plans: Plan[];                 // Plan & Installment as in lib/mock/client-side.ts
  transactions: Transaction[];
  readNotificationIds: string[];
  requests: ("review" | "contest" | "deletion")[];
};
type PartnerStore = { id; name; category: StoreCategory; address; commune; wilaya; lat; lng; openingHours; maxBasketDa };
type StoreWithDistance = PartnerStore & { distanceKm: number };
// Cashier side (lib/caisse/types.ts)
type Product = { id; name; category; priceDa; stock; active };
type SaleView = { id; productId; productName; priceDa; downPaymentDa; status: SaleStatus; months; planId; createdAt; expiresAt };
type OfferView = { id; storeName; storeCommune; productName; priceDa; downPaymentDa; options: { months: 3|4|5; monthlyDa }[];
  status: SaleStatus; planId; availableCapDa; block: "late_installment" | "card_frozen" | "cap_exceeded" | null };
type SaleStatus = "pending" | "opened" | "accepted" | "paid" | "canceled" | "expired";
type StoreCategory = "electromenager" | "mode" | "meubles" | "telephonie" | "informatique" | "optique";
```

## CEO console definitions (`/admin`, `lib/server/admin-repo.ts`)
- **Validated sale** = plan whose down payment (installment 0) is paid. **Volume** = sum of their prices.
- **Outstanding** = unpaid monthly installments of validated plans. **Late** = those past their due date.
  **Encours en retard** = late / outstanding (portfolio at risk).
- **Collected** = every paid installment (down payments included).
- **Estimated revenue** = volume × merchant commission typed in the console (an assumption, not a negotiated rate).
- Funnel: QR created → opened (`opened_at`) → accepted (`accepted_at`) → down payment paid.
- Client notifications are now read from the `notifications` table (new `created_at`), so reminders sent from `/admin` appear in the app.

## Sale flow (cashier → client)
1. Cashier (`/caisse`) picks a product in the catalogue → M01 (`/caisse/vente?produit=…`, name/price adjustable) →
   `POST /api/caisse/sales` → M04 (`/caisse/vente/QV-…`) shows a QR of `<origin>/client-side/offre/QV-…` + the reference.
2. Client scans it in the Scanner tab (camera, `jsqr`) or types the reference → C07 `/client-side/offre/QV-…`
   (`GET /api/client/offers/:code` → cashier sees "le client consulte").
3. Client picks 3/4/5 months, ticks consent → `POST …/accept` creates plan `QI-…` (all installments unpaid) and links it to the sale.
4. Client pays the 25 % down payment on `/client-side/payer` (Chargily or balance) → "purchase" transaction
   `Acompte · <product>` in the client history; the cashier's M04 turns to "vente validée · acompte payé".

## Payment flow (Chargily)
1. Client picks EDAHABIA/CIB → `POST /api/client/payments` creates a `payments` row + a Chargily checkout
   (`amount`, `currency: "dzd"`, `payment_method`, `success_url`/`failure_url` = `/client-side/paiement?id=…`,
   `webhook_endpoint` when `APP_URL` is public HTTPS, `chargily_pay_fees_allocation: "merchant"` → 0 DA fees for the client).
2. The client pays on Chargily's page, then comes back to `/client-side/paiement`.
3. Settlement happens once: signed webhook `checkout.paid`, or `GET /api/client/payments/:id` which retrieves the
   checkout from Chargily. The redirect itself is never trusted.

## No-DB behaviour
Without `DATABASE_URL` the API answers 503 and the app shows "Serveur indisponible" with a retry.

## Expansion engine (`/admin/expansion`, `lib/server/expansion-repo.ts`)
- `scripts/score-grid.ts` writes `expansion_grid`: one row per (250 m cell, store category) over Alger with `d_k`
  (distance-decayed clients that have no partner of that category within 1 km), `partners_1km` and `basket_da`
  (average accepted sale price of the category).
- The API recomputes `expected_da = d_k × plans per client per month × basket × commission − visit cost ÷ (1 + partners_1km) ÷ partnership months`
  from the assumptions in the request, then keeps one cell per category within 1 km (greedy non-maximum
  suppression, `lib/expansion/nms.ts`; neighbour pairs come from PostGIS `ST_DWithin`).
- Not AI: deterministic geospatial maths, every figure explainable. The assumptions are hypotheses to validate (`lib/business.ts`).

## AI I/O
None. The expansion engine is deliberately not an AI model (see above).

## Seed data
`lib/server/seed.ts` inserts the synthetic story (2 plans, 1 installment 4 days late, 4 transactions,
4 notifications) and 12 partner stores. It runs automatically only when `SEED_DEMO_DATA=true` and the demo client does not exist yet,
and on `POST /api/client/reset` (a person presses the button). The catalogue below follows the same flag. The cashier catalogue (8 synthetic products for the fictional
Boutique Nour, `lib/mock/products.ts`) is inserted on the first `/api/caisse/*` call.
