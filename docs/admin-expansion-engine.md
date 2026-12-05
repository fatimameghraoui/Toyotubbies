# Qist Admin — Merchant Expansion Engine

**Feature:** given existing `partner_stores`, find and rank nearby shops worth contracting,
optimising for geographic clustering. Output: ranked list + spatial map in the admin dashboard.

---

## 0. This is a geospatial optimisation problem, not a machine-learning one

Worth being clear before any code is written, because calling it "the AI model" will push you
toward the wrong architecture.

The ranking is **deterministic maths**: distance decay, density estimation, and a weighted
score. It needs no training data, no model, no inference endpoint. It is also *better* for
being deterministic — an admin asking "why is this shop ranked first?" gets an exact answer,
and the weights are tunable by hand.

**Where an LLM genuinely earns its place here:**

| Task | Use an LLM? |
|---|---|
| Ranking candidates by distance and density | **No** — closed-form maths |
| Deciding how many partners are "nearby" | **No** — a threshold you set |
| Writing the one-line justification shown to the admin | **Yes** — natural language from structured facts |
| Classifying a shop's category into your taxonomy | **Maybe** — only where Places types are ambiguous |
| Drafting the outreach message to the shopkeeper | **Yes** |

Build the deterministic core first. The LLM layer is a thin wrapper at the end, and the
feature works without it.

---

## 1. Why clustering is the right objective (the business case)

State this in the dashboard, because it justifies the whole feature:

1. **Field-ops cost.** One agent visit covers several shops in a dense cluster. Acquisition
   cost per merchant falls roughly with cluster density.
2. **Limit utilisation.** A customer with a 60 000 DA limit surrounded by six Qist shops will
   use it. The same customer with one distant partner will not. **Dense clusters raise
   revenue per customer, not just per merchant.**
3. **Brand density.** Seeing the Qist sticker in five shops on one street does more for trust
   than five shops across five wilayas — and trust is your central obstacle.
4. **Recovery and support.** Disputes, merchant training and cash reconciliation are all
   cheaper when visits are geographically batched.

**The non-obvious corollary: within a cluster you want category *diversity*, not repetition.**
Six phone shops on one street cannibalise each other and only serve one need. Six different
categories let one customer's limit circulate. The scoring model below therefore *penalises*
category saturation — this is the part most teams get wrong.

---

## 2. The legal constraint that shapes the schema

Google Maps Platform terms permit storing almost nothing from Places:

- **`place_id` — storable indefinitely.** This is your permanent key.
- **Latitude / longitude — cacheable for up to 30 consecutive calendar days**, then must be deleted.
- **Names, addresses, phone numbers, ratings, review counts — not cacheable.**

**Consequences you must design around:**

1. Your candidates table stores `place_id`, coordinates with a `fetched_at` timestamp, and
   **your own derived data** (scores, status, admin notes, contact history). Your scores are
   yours; the Places content is not.
2. A scheduled job deletes coordinates older than 30 days. Re-fetch by `place_id` to refresh.
3. Names and ratings are fetched **live** when the admin opens the list, never persisted.
4. Display requires Google attribution. Simplest compliant route: use Google Maps as the
   basemap (see §6).

> If this constraint becomes painful at scale, the alternative is an OpenStreetMap-derived
> dataset (Overture/Overpass), which you may store freely. Lower coverage quality in Algeria,
> but no caching restrictions. Worth evaluating if the 30-day cycle proves annoying.

---

## 3. Schema

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

-- Your existing table: add a geography column and index it
ALTER TABLE partner_stores
  ADD COLUMN IF NOT EXISTS geog geography(Point, 4326)
  GENERATED ALWAYS AS (ST_MakePoint(lng, lat)::geography) STORED;

CREATE INDEX IF NOT EXISTS partner_stores_geog_idx
  ON partner_stores USING GIST (geog);

-- Candidates discovered via Places
CREATE TABLE candidate_stores (
  place_id          text PRIMARY KEY,          -- storable indefinitely
  lat               double precision,           -- 30-day TTL
  lng               double precision,           -- 30-day TTL
  geog              geography(Point, 4326),
  coords_fetched_at timestamptz,                -- drives the purge job

  category          text,                       -- your taxonomy, your data
  wilaya            text,

  -- all derived by you, therefore permanently storable
  proximity_score   double precision,
  diversity_score   double precision,
  quality_score     double precision,
  final_score       double precision,
  nearby_partners   integer,
  nearest_partner_m double precision,
  scored_at         timestamptz,

  status            text DEFAULT 'suggested',   -- suggested|contacted|negotiating|signed|rejected
  admin_note        text,
  contacted_at      timestamptz
);

CREATE INDEX candidate_stores_geog_idx ON candidate_stores USING GIST (geog);
CREATE INDEX candidate_stores_score_idx ON candidate_stores (final_score DESC);
```

**The 30-day purge — do not skip this:**

```sql
UPDATE candidate_stores
SET lat = NULL, lng = NULL, geog = NULL
WHERE coords_fetched_at < now() - interval '30 days';
```

Run it daily. `place_id`, your scores and your pipeline status all survive; only the
coordinates go. Re-fetch on demand.

---

## 4. The scoring model

### 4.1 Proximity — kernel density of existing partners

The core measure. Rather than "distance to the nearest partner" (which rewards a candidate
next to one isolated shop), use the **summed distance-decayed influence of all partners**:

```
P(c) = Σ  exp( −d(c, pᵢ) / τ )
       i
```

where `d` is metres and `τ` is the decay constant. **Set τ = 400 m** — roughly five minutes'
walk, the distance within which a customer treats two shops as "the same place". Partners
beyond ~1.5 km contribute almost nothing, which is the behaviour you want.

This naturally rewards a candidate sitting among *many* partners over one sitting beside a
single partner, which is exactly "clustering" rather than "adjacency".

### 4.2 Category diversity — penalise saturation

```
D(c) = 1 / (1 + S(c))

S(c) = Σ  exp( −d(c, pᵢ) / τ )   for partners pᵢ of the SAME category
       i
```

A candidate phone shop surrounded by phone shops scores near 0. The same shop among
furniture and appliance partners scores near 1.

### 4.3 Quality — from live Places data, never stored

```
Q(c) = normalise( rating × log(1 + user_rating_count) )
```

Computed at fetch time from the live response and stored only as the derived number.

### 4.4 Final score

```
final = 0.55·P̂  +  0.25·D  +  0.20·Q
```

`P̂` is `P(c)` min-max normalised across the candidate set. **Weights are deliberate, not
tuned:** the brief says focus on distance, so proximity dominates at 55%. Expose all three as
config so the admin can re-weight without a deploy.

### 4.5 A hard constraint, not just a score

Drop any candidate with **zero partners within 2 km**. An isolated shop is not an expansion
opportunity — it is a new cluster, which is a different and more expensive decision. Surface
those separately under "new zone", never mixed into the ranking.

---

## 5. The SQL that does the work

```sql
WITH scored AS (
  SELECT
    c.place_id,
    c.category,
    -- 4.1 proximity: distance-decayed density of all partners
    COALESCE(SUM(EXP(-ST_Distance(c.geog, p.geog) / 400.0)), 0) AS proximity_raw,
    -- 4.2 saturation: same-category partners only
    COALESCE(SUM(
      CASE WHEN p.category = c.category
           THEN EXP(-ST_Distance(c.geog, p.geog) / 400.0)
           ELSE 0 END), 0)                                       AS saturation_raw,
    COUNT(p.id) FILTER (WHERE ST_DWithin(c.geog, p.geog, 500))   AS partners_within_500m,
    MIN(ST_Distance(c.geog, p.geog))                             AS nearest_partner_m
  FROM candidate_stores c
  LEFT JOIN partner_stores p
    ON ST_DWithin(c.geog, p.geog, 2000)     -- 2 km cut-off, uses the GIST index
  WHERE c.status = 'suggested' AND c.geog IS NOT NULL
  GROUP BY c.place_id, c.category
)
SELECT
  place_id,
  partners_within_500m,
  ROUND(nearest_partner_m)                                    AS nearest_partner_m,
  ROUND((
      0.55 * (proximity_raw / NULLIF(MAX(proximity_raw) OVER (), 0))
    + 0.25 * (1.0 / (1.0 + saturation_raw))
    + 0.20 * COALESCE(quality_score, 0.5)
  )::numeric, 4)                                              AS final_score
FROM scored
WHERE nearest_partner_m IS NOT NULL          -- enforces §4.5
ORDER BY final_score DESC
LIMIT 50;
```

**Two things that make this fast:** `ST_DWithin` on a `geography` column uses the GIST index
(`ST_Distance < x` in a WHERE clause does not), and the 2 km join cut-off keeps the cross
product small. At a few thousand candidates this runs in milliseconds.

---

## 6. Candidate discovery

**Places API (New) — Nearby Search**, one call per search origin:

```
POST https://places.googleapis.com/v1/places:searchNearby
X-Goog-FieldMask: places.id,places.location,places.types,
                  places.rating,places.userRatingCount,places.displayName
```

**Keep the field mask minimal — it is billed by SKU tier.** `id` and `location` are the cheap
Essentials fields; `rating` and `userRatingCount` push you up a tier. Request them only on the
scoring pass, not on every refresh.

**Where to search from:** not a uniform grid over the wilaya, which wastes most calls on empty
space. Search from **the centroids of your existing partner clusters** — run DBSCAN
(`eps = 600 m`, `minPts = 2`) over `partner_stores`, take each cluster centroid, and search a
radius around it. You are looking for shops near where you already are, which is the whole
objective.

---

## 7. The map

**Google Maps JS API as basemap + deck.gl `GoogleMapsOverlay` on top.** This keeps Places
attribution compliant while giving you the geospatial-intelligence look.

Layers, bottom to top:

| Layer | Data | Purpose |
|---|---|---|
| `HexagonLayer` | existing partners | Coverage density — where you are strong and weak |
| `ScatterplotLayer` | existing partners, teal `#00897A` | Where you already are |
| `ScatterplotLayer` | candidates, shrimp `#B4442A`, radius ∝ `final_score` | The recommendation |
| `ArcLayer` (on hover) | candidate → its partners within 500 m | **Shows *why* it scored** |

That last layer is the one that makes the dashboard persuasive. Hovering a candidate draws
arcs to every partner it would cluster with — the score stops being a number and becomes a
picture. Pair it with the plain-language reason from §8.

Colour by **lightness as well as hue** so the map is readable in greyscale and to colour-blind
users; never encode rank by hue alone.

---

## 8. Where the LLM goes

One call, after ranking, over the top N only:

```
Input (structured, from your own DB):
  { nearby_partners: 4, nearest_m: 180, category: "électroménager",
    same_category_nearby: 0, rating: 4.3, reviews: 210, wilaya: "Alger" }

Output (one sentence, French):
  "4 partenaires à moins de 500 m, le plus proche à 180 m, et aucune
   enseigne d'électroménager dans la zone — ce magasin densifie le
   cluster sans concurrencer un partenaire existant."
```

Feed it **only your derived numbers**, never raw Places content, which keeps the storage
question clean. Cache the generated sentence against `place_id` — it is your text, not
Google's.

---

## 9. Build order

1. `CREATE EXTENSION postgis` + the geography columns and GIST indexes
2. DBSCAN over `partner_stores` → cluster centroids (`scripts/cluster-partners.ts`)
3. Places Nearby Search from each centroid → upsert `candidate_stores`
4. The scoring query (§5) as a materialised view or a scheduled job
5. API route `GET /api/admin/expansion` returning ranked candidates, hydrating names live
6. The map component
7. The daily 30-day coordinate purge job
8. The LLM justification layer — last, and optional

Ship after step 6. Steps 7–8 are polish.

---

## 10. THE MODEL — unserved demand × category gap × acquisition cost

> **This section supersedes the weighted score in §4.4.** It keeps §4.1's distance decay as a
> building block and replaces the abstract 0–1 score with an expected monthly contribution in
> dinars. Zone repayment risk is deliberately excluded — at pilot scale there is not enough
> payment history for it to be anything but noise, and saying so is a stronger position than
> including a number you cannot defend.

### 10.0 The key move: demand and category gap are one term, not two

The instinct is to score "customers nearby" and "category gap" separately and add them. Don't
— they multiply, and collapsing them is both simpler and more correct.

**Make "unserved" category-specific.** A customer living among four furniture partners but no
phone shop is *fully served for furniture and completely unserved for phones*. A candidate
phone shop near them is valuable; a fifth furniture shop is not.

So for a candidate in category **k** at location **c**:

```
D_k(c) = Σ  exp( −d(c, j) / τ ) · unserved_k(j)
         j

unserved_k(j) = 1  if customer j has NO partner of category k within 1 km
                0  otherwise
```

One term now carries distance decay, customer density, coverage gaps **and** category fit.
There is nothing to weight against anything else, which removes the arbitrary coefficients
that make most hackathon scoring models unconvincing.

### 10.1 The objective

```
E[contribution per month]  =  D_k(c) · p_k · B_k · m  −  A(c)
```

| Term | Meaning | Source |
|---|---|---|
| `D_k(c)` | Category-k-unserved customers reachable from c | `clients` + `partner_stores` + `products` |
| `p_k` | Plans per customer per month in category k | `plans` + `sales` |
| `B_k` | Average basket in category k for that zone | `sales` |
| `m` | Commission rate (0.08) | config |
| `A(c)` | Amortised acquisition cost | distance (§10.4) |

Distance enters **twice** — through the decay in `D_k`, and through cluster density in `A(c)`.
That is the distance constraint the brief asks for, now expressed in money.

### 10.2 Don't geocode your customers — bin them to communes

A trap worth avoiding before you write any code.

The obvious approach is to geocode each client's KYC address. But coordinates returned by
Google's Geocoding API fall under the same 30-day caching limit as Places coordinates, so a
permanent `clients.geog` column built that way is not compliant — and re-geocoding your whole
customer base monthly is absurd.

**Instead, aggregate customers to commune centroids taken from open data** (OSM or the
national administrative dataset). Algeria has ~1 540 communes; at the scale this model
operates — "is there unmet demand around here?" — commune resolution is entirely sufficient,
and it is:

- free, with no API calls and no spend,
- permanently storable, since it is not Google data,
- robust to the messy free-text addresses KYC will actually produce.

```sql
CREATE TABLE commune_centroids (
  wilaya   text,
  commune  text,
  geog     geography(Point, 4326),
  PRIMARY KEY (wilaya, commune)
);
CREATE INDEX ON commune_centroids USING GIST (geog);
```

Then `D_k` sums over communes weighted by customer count, rather than over individual
customers. Same maths, a fraction of the cost, and no legal exposure.

### 10.3 Smoothing — still needed, just applied elsewhere

Dropping repayment risk does **not** remove the small-sample problem; it moves it to `p_k`
and `B_k`. A commune with four sales, two of which are phones, shows 50% phone demand. That
is noise, and left raw it will dominate your ranking.

Apply additive smoothing to category shares, toward the national mix:

```
            n_zone,k  +  κ · share_global,k
share_k  =  ─────────────────────────────────
                 n_zone  +  κ
```

with **κ ≈ 20**. A commune with 5 sales sits close to the national mix; one with 500 reflects
its own behaviour. Same treatment for `B_k`, shrunk toward the national category average.

> **Say this in the demo.** *"We don't trust a 50% category share computed from four sales, so
> sparse zones are shrunk toward the national mix."* Twenty lines of code, and it demonstrates
> more statistical maturity than any model architecture would.

### 10.4 Acquisition cost

```
A(c) = base_visit_cost / (1 + partners_within_1km)
```

One field visit covers every partner in a dense cluster, so the marginal cost of signing a
shop falls as the cluster tightens. This is where "close together" stops being aesthetic and
becomes money — and it is what stops the model from recommending an isolated shop next to a
large untapped population.

Set `base_visit_cost` as a config value (transport, agent time, onboarding, amortised over
the expected partnership length). Make it editable in the dashboard — an admin changing it
and watching the ranking reorder is a genuinely good demo moment.

### 10.5 The query

```sql
WITH
-- customers per commune, with category-specific coverage
demand AS (
  SELECT cc.wilaya, cc.commune, cc.geog,
         COUNT(cl.id)                                AS n_clients,
         pr.category
  FROM commune_centroids cc
  JOIN clients cl ON cl.commune = cc.commune AND cl.wilaya = cc.wilaya
  CROSS JOIN (SELECT DISTINCT category FROM products) pr
  GROUP BY cc.wilaya, cc.commune, cc.geog, pr.category
),
-- is that commune already served in that category?
unserved AS (
  SELECT d.*,
         NOT EXISTS (
           SELECT 1 FROM partner_stores p
           WHERE p.category = d.category
             AND ST_DWithin(p.geog, d.geog, 1000)
         ) AS is_unserved
  FROM demand d
),
-- smoothed propensity and basket per zone × category  (§10.3)
behaviour AS (
  SELECT cl.wilaya, cl.commune, pr.category,
         (COUNT(*) + 20 * AVG(COUNT(*)) OVER (PARTITION BY pr.category))
           / (SUM(COUNT(*)) OVER (PARTITION BY cl.wilaya, cl.commune) + 20.0)
                                                     AS share_k,
         AVG(s.amount)                               AS basket_k
  FROM sales s
  JOIN plans p   ON p.id = s.plan_id
  JOIN clients cl ON cl.id = p.client_id
  JOIN products pr ON pr.id = s.product_id
  GROUP BY cl.wilaya, cl.commune, pr.category
),
scored AS (
  SELECT
    c.place_id,
    c.category,
    -- D_k(c): reachable, category-unserved customers
    SUM(u.n_clients * EXP(-ST_Distance(c.geog, u.geog) / 400.0))
      FILTER (WHERE u.is_unserved)                   AS reachable_unserved,
    COUNT(DISTINCT p.id) FILTER (WHERE ST_DWithin(c.geog, p.geog, 1000))
                                                     AS partners_within_1km,
    MIN(ST_Distance(c.geog, p.geog))                 AS nearest_partner_m
  FROM candidate_stores c
  LEFT JOIN unserved u
    ON u.category = c.category AND ST_DWithin(c.geog, u.geog, 5000)
  LEFT JOIN partner_stores p
    ON ST_DWithin(c.geog, p.geog, 2000)
  WHERE c.status = 'suggested' AND c.geog IS NOT NULL
  GROUP BY c.place_id, c.category, c.geog
)
SELECT
  s.place_id,
  s.category,
  ROUND(s.reachable_unserved)                        AS reachable_unserved,
  s.partners_within_1km,
  ROUND(s.nearest_partner_m)                         AS nearest_partner_m,
  ROUND((
      s.reachable_unserved * b.share_k * b.basket_k * 0.08
    - (8000.0 / (1 + s.partners_within_1km))
  )::numeric)                                        AS expected_da_per_month
FROM scored s
LEFT JOIN behaviour b ON b.category = s.category
WHERE s.nearest_partner_m IS NOT NULL                -- §4.5: no isolated shops
ORDER BY expected_da_per_month DESC
LIMIT 50;
```

Column names are assumed — adjust to your actual schema. The structure is what matters:
three CTEs that each answer one question, joined into one number.

### 10.6 What the admin sees

Lead with money, keep the components visible underneath for explainability:

```
┌──────────────────────────────────────────────────────────┐
│  Électro Center · Bab Ezzouar            +34 200 DA/mois  │
│  ────────────────────────────────────────────────────────│
│  182 clients sans partenaire électroménager à proximité   │
│  4 partenaires à moins d'1 km · le plus proche à 180 m    │
│  Coût d'acquisition estimé : 1 600 DA                     │
│                              [ Contacter ]  [ Ignorer ]   │
└──────────────────────────────────────────────────────────┘
```

**An admin reads that and acts. "Score: 0.87" tells them nothing.**

### 10.7 The map, for this model

Three layers that each show one term of the equation:

| Layer | Shows | Term |
|---|---|---|
| `HeatmapLayer`, warm | customers **unserved in the selected category** | `D_k` |
| `ScatterplotLayer`, teal | existing partners, filtered by category | coverage |
| `ScatterplotLayer`, shrimp, radius ∝ expected DA | ranked candidates | the objective |

Add a **category selector** at the top. Switching it recolours the heat map and reorders the
list, and the admin watches coverage gaps move. That single interaction demonstrates the
whole model in about four seconds — which is roughly the attention you get in a demo.

On hover, draw `ArcLayer` connections from the candidate to the partners it clusters with.
The score stops being a number and becomes a picture.

---

## 10b. Reference — signals considered and set aside


Three signals were evaluated and deliberately left out. Being able to say *why* you excluded
something is worth as much in a defence as what you included.

### Zone repayment health — `installments` + `payments`

On-time rate by commune, used to discount expansion into zones that pay badly. Conceptually
the most interesting signal available — credit risk as a spatial variable — and the right
thing to add once there is history.

**Excluded for now because the data does not exist yet.** At pilot scale a commune will have
a handful of matured instalments; any rate computed from them is noise, and smoothing it
toward the national mean (§10.3) would pull it so close to that mean that it changes no
ranking. Adding a term that cannot move the answer is decoration.

Revisit at roughly 300+ matured instalments per zone.

### Foot traffic / popular times

Not storable under the Places terms, thin coverage in Algeria, and largely duplicates what
`rating × review count` already proxies.

### `notifications` and `support_requests`

`notifications` describes your own messaging behaviour, not a shop's value. `support_requests`
is a plausible quality signal but volumes at pilot scale are far too small to mean anything —
revisit at hundreds of merchants.

> **Three signals that interact beat ten that don't.** Every parameter past this point costs
> explainability and buys very little, and an admin who cannot explain a ranking will stop
> trusting it.

---

## 11. Using Claude Code for this

Yes — this is exactly what it is good at: a multi-file feature in a repo it can read, with a
database it can already reach.

**Before starting**, append to `CLAUDE.md`:

```markdown
## Expansion engine
Google Places data is NOT storable: place_id indefinitely, lat/lng max 30 days,
names/ratings/addresses never. Hydrate live, store only derived scores.
Distance maths runs in PostGIS, never in JS.
Always use ST_DWithin (index-backed), never ST_Distance in a WHERE clause.
```

Then, one step at a time — not one giant prompt:

```
Read @admin-expansion-engine.md. Implement step 1: add the geography
columns and GIST indexes as a migration against the Neon DB in this
project. Show me the migration before running it.
```

```
Now step 2: DBSCAN over partner_stores, eps 600m, minPts 2, haversine
metric. Output cluster centroids as JSON. Put it in scripts/.
```

```
Step 4: implement the scoring query from §5 as a scheduled job that
writes into candidate_stores. Use ST_DWithin for the join.
```

**Two habits that matter here:**

- **Ask for the migration before it runs.** Claude Code has your Neon connection, and a
  schema change against a live database is not something to discover afterwards. Use plan
  mode (`Shift+Tab`) for anything touching the DB.
- **Seed test data first.** Ask it to insert 30 fake partner stores around Algiers with
  realistic coordinates before wiring the Places API. You can then develop and demo the
  scoring and the map with zero API spend, and only connect Places once the maths is right.

For a hackathon demo, step 8 can be skipped entirely and steps 3 and 7 faked with seeded
data — the map and the ranking are what the jury sees.
