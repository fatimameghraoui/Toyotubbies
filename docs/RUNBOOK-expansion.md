# Runbook — Expansion Engine, terminal to deployed

Follow in order. Each step says **what to type** and **what to check before moving on**.
Don't skip the checks — every one of them catches a failure that is cheap now and expensive later.

Rough total: **4–6 hours**, of which the model itself is about one.

---

# PHASE 0 — Safety net (15 min)

Do not skip this phase. You are about to let an agent run DDL against the only copy of your data.

### Step 1 — Commit what you have

```powershell
cd C:\path\to\qist
git init                 # if not already
git add -A
git commit -m "before expansion engine"
```

**Check:** `git status` is clean.

### Step 2 — Create a Neon branch

In the Neon console: your project → **Branches** → **New Branch**, name it `dev-expansion`,
branched from `main`. It is a copy-on-write clone — instant, and it holds your real data.

Copy its connection string.

**Check:** the branch appears in the list and shows a connection string.

### Step 3 — Point your env at the branch

In `.env.local`:

```
DATABASE_URL="postgresql://...dev-expansion...neon.tech/neondb?sslmode=require"
```

**Check — do this, don't assume:**

```powershell
node -e "console.log(process.env.DATABASE_URL)" 
```
or just open `.env.local` and confirm the host contains your branch, not `main`.

> If this is wrong, every later step runs against production and the safety net does not exist.

---

# PHASE 1 — Start Claude Code (5 min)

### Step 4 — Launch

```powershell
cd C:\path\to\qist
claude
```

### Step 5 — Confirm it sees your rules

```
What constraints are in my CLAUDE.md?
```

**Check:** it lists the no-wallet / no-marketplace / Places-caching rules. If it doesn't,
`CLAUDE.md` is in the wrong place — it must be at the repo root.

---

# PHASE 2 — Audit, read-only (30 min)

### Step 6 — Find out what's actually in the database

```
Connect to the Neon dev branch. Don't modify anything.

1. Dump the full schema for partner_stores, clients, products, sales, plans.
2. Show 5 sample rows from each.
3. Write scripts/audit.ts (read-only) reporting:
   - partner_stores: null/zero lat-lng, coords outside Algeria
     (lat 18-37, lng -9 to 12), rows where lat/lng look swapped
   - clients: distinct wilaya and commune values with counts
   - products: distinct categories with counts
   - sales: amount min/max/median, nulls, outliers

Output a summary. Change nothing.
```

### Step 7 — Read the output yourself

**Check these three things personally:**

| Look for | Why it matters |
|---|---|
| Coordinates outside Algeria | A store at `lat 3.05, lng 36.7` has swapped columns — it's in the Gulf of Guinea |
| Spelling variants in `commune` | "Alger", "ALGER", "Algiers", "الجزائر" are the same place to you and four places to Postgres |
| Category list | These become the `k` in the model. If they're inconsistent, the model is |

> **The commune list is the real work of this whole build.** If it doesn't normalise, the join
> to `commune_centroids` matches nothing, every candidate scores zero reachable demand, and it
> looks like a logic bug when it is a string bug.

---

# PHASE 3 — Clean (45 min)

### Step 8 — Normalise place names

```
Normalise clients.wilaya and clients.commune to a canonical list.
Add wilaya_norm and commune_norm columns — keep the originals.
Show me the proposed mapping table BEFORE applying anything.
```

**Check:** read the mapping yourself. **This is the one decision not to delegate** — you know
which Algerian place names refer to the same place and the model does not. Expect it to get
Arabic-script and French variants of the same commune wrong.

### Step 9 — Fix coordinates

```
Fix the partner_stores coordinate problems found in the audit.
For swapped lat/lng, swap them. For nulls or out-of-range values,
flag the rows in a report — don't guess coordinates.
Show me the migration before running it.
```

**Check:** no row is given an invented location. Flagged is fine; fabricated is not.

---

# PHASE 4 — Spatial foundation (30 min)

### Step 10 — PostGIS

```
Read @docs/admin-expansion-engine.md §3.
Add the postgis extension, geography columns and GIST indexes
to partner_stores and candidate_stores. Show me the migration first.
```

**Check:**
```sql
SELECT postgis_version();
SELECT count(*) FROM partner_stores WHERE geog IS NOT NULL;
```
The second must equal your store count.

### Step 11 — Commune centroids

```
Read @docs/admin-expansion-engine.md §10.2.
Create commune_centroids and seed it from open data for every
wilaya present in clients. Do NOT use the Google Geocoding API.
```

**Check — the most important check in the runbook:**

```sql
SELECT count(*) FROM clients c
JOIN commune_centroids cc ON cc.commune = c.commune_norm;
```

**This must be close to your total client count.** If it's near zero, step 8 didn't work and
nothing downstream will. Fix it here, not later.

---

# PHASE 5 — Demo data (30 min)

Skip only if you already have 30+ partners and 100+ sales.

### Step 12 — Seed

```
Seed realistic demo data around Algiers:
- 30 partner_stores in 3 clusters (Bab Ezzouar, Alger Centre, Cheraga),
  spread across 5 categories
- 200 clients distributed across nearby communes
- 400 sales with realistic baskets (15 000 - 90 000 DA) skewed by category
Mark every seeded row with is_demo = true so it can be deleted later.
```

**Check:** `is_demo` exists on every seeded row. You will want to purge this before the real
pilot, and untagged fake data is very hard to find later.

---

# PHASE 6 — The model (45 min)

### Step 13 — Scoring

```
Read @docs/admin-expansion-engine.md §10.5.
Implement the scoring query as scripts/score-candidates.ts, writing
results into candidate_stores. Adapt the column names to our real schema.
Use ST_DWithin for all joins, never ST_Distance in a WHERE clause.
```

### Step 14 — Sanity-check the output

Run it, then verify **by hand**:

```sql
SELECT place_id, category, reachable_unserved,
       partners_within_1km, expected_da_per_month
FROM candidate_stores ORDER BY expected_da_per_month DESC LIMIT 10;
```

**Three checks that catch a broken model:**

1. **Is `reachable_unserved` ever zero for everything?** → the commune join failed (step 11).
2. **Does the top result make sense on a map?** Look up its coordinates. If the #1 candidate is
   nowhere near a cluster, the decay or the units are wrong (`ST_Distance` on `geography`
   returns **metres** — if you get kilometres, something is cast to `geometry`).
3. **Vary `base_visit_cost` from 2 000 to 20 000 and re-run.** The ranking should reorder,
   favouring dense clusters as cost rises. If nothing moves, the acquisition term isn't wired in.

---

# PHASE 7 — API (30 min)

### Step 15 — The route

```
Create GET /api/admin/expansion returning ranked candidates with
their component scores. Admin-auth only. Paginate at 50.
Do not persist any Google Places field except place_id.
```

**Check:** hit it in the browser. JSON comes back, and it is behind auth — open it in a private
window and confirm you get a 401.

---

# PHASE 8 — The map (60 min)

### Step 16 — Build it

```
Read @docs/admin-expansion-engine.md §10.7.
Build the admin map page: Google Maps basemap with a deck.gl
GoogleMapsOverlay. Heatmap of category-unserved demand, teal scatter
for partners, shrimp scatter for candidates sized by expected DA.
Add a category selector that refilters both the heatmap and the list.
```

### Step 17 — Check it

**Check:** switch categories and watch the heatmap change. If it doesn't, the category filter
isn't reaching the query. **This interaction is your demo** — it shows the whole model in about
four seconds, which is roughly the attention a jury gives you.

---

# PHASE 9 — Real candidates (45 min, optional for the demo)

> For a hackathon you can skip this entirely and demo with seeded candidates. Decide by time
> remaining, not ambition.

### Step 18 — Places

```
Read @docs/admin-expansion-engine.md §6.
Implement candidate discovery via Places Nearby Search from partner
cluster centroids. Minimal field mask. Store only place_id, lat, lng
and coords_fetched_at. Never store names or ratings.
```

### Step 19 — The purge job

```
Add scripts/purge-coords.ts nulling lat/lng/geog where
coords_fetched_at is older than 30 days. Wire it to Vercel Cron, daily.
```

**Check:** this is a compliance requirement, not housekeeping. Do not ship without it.

---

# PHASE 10 — Deploy (45 min)

### Step 20 — Two API keys, not one

This catches people out. Create **two** keys in Google Cloud Console:

| Key | Used by | Restriction |
|---|---|---|
| `NEXT_PUBLIC_MAPS_KEY` | browser, Maps JS | **HTTP referrer** → your domain only |
| `PLACES_SERVER_KEY` | server, Places API | **API restriction** → Places API only |

A single unrestricted key in a `NEXT_PUBLIC_` variable is public the moment you deploy, and
Places calls are billed. Restrict both before you push.

### Step 21 — Run migrations against production

The branch was for development. Production still has the old schema.

```
Generate a single consolidated migration for everything we changed,
to run against the production Neon branch. Show it to me first.
```

**Check:** read it. Then take a Neon snapshot of production before applying.

### Step 22 — Environment variables on Vercel

Set: `DATABASE_URL` (production branch), `NEXT_PUBLIC_MAPS_KEY`, `PLACES_SERVER_KEY`.

**Check:** `DATABASE_URL` points at **main**, not `dev-expansion`. Easy to paste the wrong one.

### Step 23 — Deploy and verify

```powershell
git add -A
git commit -m "expansion engine"
git push
```

**Final checks, in order:**

1. The map loads and shows partners.
2. The category selector reorders the list.
3. `/api/admin/expansion` returns 401 when logged out.
4. The cron job appears in the Vercel dashboard.
5. `SELECT count(*) FROM candidate_stores WHERE is_demo IS NOT TRUE;` — demo data is separable.

### Step 24 — Clean up

Delete the `dev-expansion` Neon branch once production is confirmed working.

---

# If something breaks

| Symptom | Almost always |
|---|---|
| Every candidate scores 0 | Commune join failed — step 11's check |
| Top candidate is in the sea | lat/lng swapped — step 9 |
| Distances off by 1000× | `geometry` instead of `geography` — metres vs degrees |
| Query takes seconds | `ST_Distance` in a WHERE clause instead of `ST_DWithin` |
| Map blank, console 403 | API key referrer restriction doesn't include your domain |
| Places returns nothing | Field mask missing `places.id` |

---

# Hackathon triage

Short on time, cut in this order:

1. **Phase 9** — demo with seeded candidates. Nobody checks whether the shops are real.
2. **Phase 10** — demo from `localhost`. A working local demo beats a broken deployment.
3. **Phase 5** — only if you already have real data.

**Never cut:** Phase 0 (the branch), step 11's join check, or step 14's sanity checks. Those
three are what stand between a working demo and one that silently returns zeros on stage.
