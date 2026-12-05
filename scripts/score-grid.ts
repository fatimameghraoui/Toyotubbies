// Expansion engine, §10 of docs/admin-expansion-engine.md, scored on a 250 m grid instead of
// candidate_stores. Rewrites expansion_grid (one row per cell × store category), then prints the top 10.
// All distance maths runs in PostGIS; every spatial join uses ST_DWithin (GIST-indexed).
//
//   node --env-file=.env.local scripts/score-grid.ts
//
// MODEL ESTIMATE, NOT A FORECAST: the business constants come from lib/business.ts and are assumptions
// to validate with real merchants and clients before quoting any DA figure in the pitch.
//
//   expected_da (per month) = D_k * plans/client/month * B_k * commission - acq_cost / PARTNERSHIP_MONTHS
//   acq_cost                = VISIT_COST_DA / (1 + partners_1km)   (one-off, hence amortised)
import { neon } from "@neondatabase/serverless";
// Explicit .ts extension: Node runs this script directly (type stripping), without a bundler.
import { COMMISSION_RATE, PARTNERSHIP_MONTHS, PLANS_PER_CLIENT_MONTH, VISIT_COST_DA } from "../lib/business.ts";

const BOX = { latMin: 36.7, latMax: 36.79, lngMin: 2.93, lngMax: 3.2 };
const CELL_M = 250;
const TAU_M = 400; // distance decay: ~5 min walk
const UNSERVED_M = 1000; // a client is "served" in category k by a partner of k within this distance
const PARTNERS_M = 1000; // partners counted for the acquisition cost
const DEMAND_CUTOFF_M = 3000; // exp(-3000/400) ≈ 0.0006: clients further away contribute nothing measurable

// Degrees per 250 m: latitude is constant; longitude shrinks with cos(latitude), taken at the box centre.
const midLat = (BOX.latMin + BOX.latMax) / 2;
const dLat = CELL_M / 111_320;
const dLng = CELL_M / (111_320 * Math.cos((midLat * Math.PI) / 180));
const rows = Math.ceil((BOX.latMax - BOX.latMin) / dLat);
const cols = Math.ceil((BOX.lngMax - BOX.lngMin) / dLng);

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (run with --env-file=.env.local)");
const sql = neon(url);

// $1..$14 are numeric parameters, so no value is ever spliced into the SQL text.
const params = [
  BOX.latMin, BOX.lngMin, dLat, dLng, rows, cols, // $1..$6
  TAU_M, UNSERVED_M, PARTNERS_M, DEMAND_CUTOFF_M, // $7..$10
  PLANS_PER_CLIENT_MONTH, COMMISSION_RATE, VISIT_COST_DA, // $11..$13
  PARTNERSHIP_MONTHS, // $14
];

const SCORE = `
WITH
cells AS (                       -- cell centres; row 0 / col 0 = south-west corner
  SELECT format('r%sc%s', i, j) AS cell_id,
         $1::float8 + (i + 0.5) * $3::float8 AS lat,
         $2::float8 + (j + 0.5) * $4::float8 AS lng
  FROM generate_series(0, $5::int - 1) AS i, generate_series(0, $6::int - 1) AS j
),
cell_geo AS (
  SELECT c.*, ST_SetSRID(ST_MakePoint(c.lng, c.lat), 4326)::geography AS geog FROM cells c
),
cats AS (SELECT DISTINCT category FROM partner_stores),
unserved AS (                    -- (client, k) where the client has NO partner of category k within 1 km
  SELECT cl.id, cl.geog, k.category
  FROM clients cl CROSS JOIN cats k
  WHERE NOT EXISTS (
    SELECT 1 FROM partner_stores p
    WHERE p.category = k.category AND ST_DWithin(p.geog, cl.geog, $8::float8)
  )
),
demand AS (                      -- D_k(cell)
  SELECT c.cell_id, u.category, SUM(EXP(-ST_Distance(c.geog, u.geog) / $7::float8)) AS d_k
  FROM cell_geo c JOIN unserved u ON ST_DWithin(c.geog, u.geog, $10::float8)
  GROUP BY c.cell_id, u.category
),
partners AS (                    -- partners of any category within 1 km
  SELECT c.cell_id, COUNT(p.id)::int AS n
  FROM cell_geo c LEFT JOIN partner_stores p ON ST_DWithin(c.geog, p.geog, $9::float8)
  GROUP BY c.cell_id
),
basket AS (                      -- B_k: average accepted sale price per product category
  SELECT pr.category, AVG(s.price_da)::float8 AS b_k
  FROM sales s JOIN products pr ON pr.id = s.product_id
  WHERE s.status = 'accepted'
  GROUP BY pr.category
)
INSERT INTO expansion_grid (cell_id, category, lat, lng, d_k, partners_1km, acq_cost_da, basket_da, expected_da)
SELECT c.cell_id, k.category, c.lat, c.lng,
       COALESCE(d.d_k, 0),
       pa.n,
       $13::float8 / (1 + pa.n),
       b.b_k,
       COALESCE(d.d_k, 0) * $11::float8 * b.b_k * $12::float8 - $13::float8 / (1 + pa.n) / $14::float8
FROM cell_geo c
CROSS JOIN cats k
JOIN partners pa ON pa.cell_id = c.cell_id
LEFT JOIN demand d ON d.cell_id = c.cell_id AND d.category = k.category
LEFT JOIN basket b ON b.category = k.category`;

const started = Date.now();
// Replace the previous run atomically: readers never see a half-written grid.
await sql.transaction([sql.query("DELETE FROM expansion_grid"), sql.query(SCORE, params)]);

const [summary, top] = (await sql.transaction(
  [
    sql.query(`SELECT COUNT(*)::int AS rows, COUNT(DISTINCT cell_id)::int AS cells, COUNT(DISTINCT category)::int AS categories,
                      COUNT(*) FILTER (WHERE expected_da > 0)::int AS positive,
                      COUNT(*) FILTER (WHERE basket_da IS NULL)::int AS no_basket
               FROM expansion_grid`),
    sql.query(`SELECT cell_id, category, ROUND(lat::numeric, 4) AS lat, ROUND(lng::numeric, 4) AS lng,
                      ROUND(d_k::numeric, 3) AS d_k, partners_1km, ROUND(acq_cost_da) AS acq_cost_da,
                      ROUND(basket_da) AS basket_da, ROUND(expected_da) AS expected_da
               FROM expansion_grid ORDER BY expected_da DESC NULLS LAST, d_k DESC LIMIT 10`),
  ],
  { readOnly: true },
)) as [Record<string, unknown>[], Record<string, unknown>[]];

console.log(`grid ${rows} × ${cols} cells of ${CELL_M} m, scored in ${((Date.now() - started) / 1000).toFixed(1)} s`);
console.table(summary);
console.log("\nTOP 10 (cell, category) by expected DA / month — model estimate, assumptions in the header");
console.table(top);

// ---------------------------------------------------------------- non-maximum suppression
// Neighbouring cells around one gap all score high and would fill the list with the same opportunity.
// Greedy NMS per category: walk cells best-first and keep one only if no already-KEPT cell of the same
// category lies within NMS_M. PostGIS finds the neighbour pairs (ST_DWithin); JS only does the bookkeeping.
const NMS_M = 1000; // = the 1 km service radius: two picks closer than this reach the same clients

type Candidate = {
  cell_id: string; category: string; lat: number; lng: number; zone: string;
  d_k: number; partners_1km: number; basket_da: number; expected_da: number;
};

const [candidates, pairs] = (await sql.transaction(
  [
    // Positive cells only, best first; ties broken by demand then id so the result is deterministic.
    // zone = commune of the nearest partner store (KNN on the GIST index), just a readable label.
    sql.query(`SELECT g.cell_id, g.category, ROUND(g.lat::numeric, 4)::float8 AS lat, ROUND(g.lng::numeric, 4)::float8 AS lng,
                      z.commune AS zone, ROUND(g.d_k::numeric, 3)::float8 AS d_k, g.partners_1km,
                      ROUND(g.basket_da)::int AS basket_da, ROUND(g.expected_da)::int AS expected_da
               FROM expansion_grid g
               CROSS JOIN LATERAL (SELECT p.commune FROM partner_stores p ORDER BY p.geog <-> g.geog LIMIT 1) z
               WHERE g.expected_da > 0
               ORDER BY g.expected_da DESC, g.d_k DESC, g.cell_id`),
    sql.query(
      `SELECT a.category, a.cell_id AS a, b.cell_id AS b
       FROM expansion_grid a
       JOIN expansion_grid b
         ON b.category = a.category AND b.cell_id <> a.cell_id AND ST_DWithin(a.geog, b.geog, $1::float8)
       WHERE a.expected_da > 0 AND b.expected_da > 0`,
      [NMS_M],
    ),
  ],
  { readOnly: true },
)) as [Candidate[], { category: string; a: string; b: string }[]];

const neighbours = new Map<string, Set<string>>();
for (const { category, a, b } of pairs) {
  const key = `${category}|${a}`;
  if (!neighbours.has(key)) neighbours.set(key, new Set());
  neighbours.get(key)!.add(b);
}

const kept: Candidate[] = [];
const keptCells = new Map<string, Set<string>>(); // category -> kept cell ids
for (const c of candidates) {
  const keptHere = keptCells.get(c.category) ?? new Set<string>();
  const near = neighbours.get(`${c.category}|${c.cell_id}`) ?? new Set<string>();
  if ([...near].some((id) => keptHere.has(id))) continue; // a better kept cell is within NMS_M
  keptHere.add(c.cell_id);
  keptCells.set(c.category, keptHere);
  kept.push(c);
}

console.log(`\nNMS (${NMS_M} m, per category): ${candidates.length} positive cells → ${kept.length} distinct opportunities`);
console.table(
  [...keptCells].map(([category, ids]) => ({
    category,
    positive: candidates.filter((c) => c.category === category).length,
    distinct: ids.size,
  })),
);
console.log("\nTOP 10 DISTINCT OPPORTUNITIES (DA / month, model estimate)");
console.table(kept.slice(0, 10));
