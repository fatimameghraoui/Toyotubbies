// Expansion engine read side (docs/admin-expansion-engine.md §10). Read-only.
// expansion_grid (written by scripts/score-grid.ts) stores the assumption-free terms per (cell, category):
// D_k, partners within 1 km, average basket. The expected DA is recomputed here from the admin's live
// assumptions, so changing the commission or the partnership length re-ranks without rewriting anything.
// All distance maths runs in PostGIS; joins use ST_DWithin (GIST-indexed).
import { sql } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { COMMISSION_RATE, PARTNERSHIP_MONTHS, PLANS_PER_CLIENT_MONTH, VISIT_COST_DA } from "@/lib/business";
import { NMS_RADIUS_M, nonMaxSuppression, type NeighbourPair } from "@/lib/expansion/nms";
import {
  ASSUMPTION_BOUNDS,
  EXPANSION_CATEGORIES,
  type ExpansionAssumptions,
  type ExpansionPartner,
  type ExpansionResult,
  type HeatCell,
  type Opportunity,
} from "@/lib/expansion/types";
import type { StoreCategory } from "@/lib/mock/stores";

const CELL_M = 250;
const SERVICE_M = 1000;
const MAX_OPPORTUNITIES = 12;

export const DEFAULT_ASSUMPTIONS: ExpansionAssumptions = {
  commissionPct: Math.round(COMMISSION_RATE * 1000) / 10,
  partnershipMonths: PARTNERSHIP_MONTHS,
  visitCostDa: VISIT_COST_DA,
  plansPerClientMonth: PLANS_PER_CLIENT_MONTH,
};

/** Reads assumptions from query params, falling back to the defaults and clamping to safe bounds. */
export function parseAssumptions(params: URLSearchParams): ExpansionAssumptions {
  const read = (key: keyof ExpansionAssumptions) => {
    const raw = params.get(key);
    const n = raw === null || raw.trim() === "" ? NaN : Number(raw.replace(",", "."));
    const { min, max } = ASSUMPTION_BOUNDS[key];
    return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : DEFAULT_ASSUMPTIONS[key];
  };
  return {
    commissionPct: read("commissionPct"),
    partnershipMonths: read("partnershipMonths"),
    visitCostDa: read("visitCostDa"),
    plansPerClientMonth: read("plansPerClientMonth"),
  };
}

export function parseCategory(raw: string | null): StoreCategory | null {
  return raw && (EXPANSION_CATEGORIES as string[]).includes(raw) ? (raw as StoreCategory) : null;
}

type Row = Record<string, unknown>;
const rows = async (db: Db, query: ReturnType<typeof sql>) => (await db.execute(query)).rows as Row[];

export async function getExpansion(db: Db, a: ExpansionAssumptions, category: StoreCategory | null): Promise<ExpansionResult> {
  // expected_da per (cell, category) from the live assumptions. Cost is one-off, so it is amortised.
  const expected = sql`(g.d_k * ${a.plansPerClientMonth}::float8 * g.basket_da * ${a.commissionPct / 100}::float8
                        - ${a.visitCostDa}::float8 / (1 + g.partners_1km) / ${a.partnershipMonths}::float8)`;
  const catFilter = category ? sql`AND g.category = ${category}` : sql``;

  const [candidates, pairs, partnerRows, meta, heatRows] = await Promise.all([
    rows(
      db,
      sql`SELECT g.cell_id, g.category, g.lat, g.lng, g.d_k, g.partners_1km, g.basket_da,
                 ${a.visitCostDa}::float8 / (1 + g.partners_1km) AS acq_cost_da,
                 ${expected} AS expected_da
          FROM expansion_grid g
          WHERE g.basket_da IS NOT NULL AND ${expected} > 0 ${catFilter}
          ORDER BY expected_da DESC, g.d_k DESC, g.cell_id`,
    ),
    rows(
      db,
      sql`WITH c AS (
            SELECT g.cell_id, g.category, g.geog FROM expansion_grid g
            WHERE g.basket_da IS NOT NULL AND ${expected} > 0 ${catFilter}
          )
          SELECT x.category, x.cell_id AS a, y.cell_id AS b
          FROM c x JOIN c y
            ON y.category = x.category AND y.cell_id <> x.cell_id AND ST_DWithin(x.geog, y.geog, ${NMS_RADIUS_M}::float8)`,
    ),
    rows(db, sql`SELECT id, name, category, commune, lat, lng FROM partner_stores ORDER BY id`),
    rows(db, sql`SELECT (SELECT count(geog)::int FROM clients) AS clients, (SELECT max(scored_at) FROM expansion_grid) AS scored_at`),
    // Heat layer: positive cells; across all categories keep each cell's best value.
    rows(
      db,
      sql`SELECT g.lat, g.lng, max(${expected}) AS expected_da
          FROM expansion_grid g
          WHERE g.basket_da IS NOT NULL AND ${expected} > 0 ${catFilter}
          GROUP BY g.lat, g.lng`,
    ),
  ]);

  type Candidate = Row & { cell_id: string; category: string };
  const kept = nonMaxSuppression(
    candidates.map((c): Candidate => ({ ...c, cell_id: String(c.cell_id), category: String(c.category) })),
    pairs as NeighbourPair[],
  );
  const top = kept.slice(0, MAX_OPPORTUNITIES);

  // Explanations for the shortlist only: unserved clients, nearest partner, partners within 1 km, zone.
  const details = new Map<string, Row>();
  if (top.length) {
    // One comma-joined string per column: Drizzle expands JS arrays into separate parameters.
    // Ids and categories are generated tokens (r12c40, telephonie) and never contain commas.
    const cells = top.map((c) => c.cell_id).join(",");
    const cats = top.map((c) => c.category).join(",");
    const detailRows = await rows(
      db,
      sql`WITH t AS (
            SELECT u.cell_id, u.category, g.geog
            FROM unnest(string_to_array(${cells}, ','), string_to_array(${cats}, ',')) AS u(cell_id, category)
            JOIN expansion_grid g ON g.cell_id = u.cell_id AND g.category = u.category
          )
          SELECT t.cell_id, t.category,
            (SELECT count(*)::int FROM clients cl
              WHERE ST_DWithin(cl.geog, t.geog, ${SERVICE_M}::float8)
                AND NOT EXISTS (SELECT 1 FROM partner_stores p
                                WHERE p.category = t.category AND ST_DWithin(p.geog, cl.geog, ${SERVICE_M}::float8))
            ) AS unserved,
            (SELECT coalesce(array_agg(p.id ORDER BY p.id), '{}') FROM partner_stores p
              WHERE ST_DWithin(p.geog, t.geog, ${SERVICE_M}::float8)) AS partner_ids,
            (SELECT round(ST_Distance(p.geog, t.geog)) FROM partner_stores p ORDER BY p.geog <-> t.geog LIMIT 1) AS nearest_m,
            (SELECT p.commune FROM partner_stores p ORDER BY p.geog <-> t.geog LIMIT 1) AS zone
          FROM t`,
    );
    for (const d of detailRows) details.set(`${d.category}|${d.cell_id}`, d);
  }

  const opportunities: Opportunity[] = top.map((c, i) => {
    const d = details.get(`${c.category}|${c.cell_id}`) ?? {};
    return {
      rank: i + 1,
      cellId: c.cell_id,
      category: c.category as StoreCategory,
      lat: Number(c.lat),
      lng: Number(c.lng),
      zone: String(d.zone ?? ""),
      dK: Math.round(Number(c.d_k) * 1000) / 1000,
      unservedClients1km: Number(d.unserved ?? 0),
      partners1km: Number(c.partners_1km),
      nearestPartnerM: d.nearest_m == null ? null : Number(d.nearest_m),
      partnerIds1km: (d.partner_ids as string[] | undefined) ?? [],
      basketDa: Math.round(Number(c.basket_da)),
      acqCostDa: Math.round(Number(c.acq_cost_da)),
      expectedDa: Math.round(Number(c.expected_da)),
    };
  });

  const heat: HeatCell[] = heatRows.map((h) => ({ lat: Number(h.lat), lng: Number(h.lng), expectedDa: Math.round(Number(h.expected_da)) }));
  const partners: ExpansionPartner[] = partnerRows.map((p) => ({
    id: String(p.id),
    name: String(p.name),
    category: String(p.category),
    commune: String(p.commune),
    lat: Number(p.lat),
    lng: Number(p.lng),
  }));
  const scoredAt = meta[0]?.scored_at;

  return {
    generatedAt: new Date().toISOString(),
    scoredAt: scoredAt ? new Date(String(scoredAt)).toISOString() : null,
    assumptions: a,
    category,
    cellM: CELL_M,
    nmsRadiusM: NMS_RADIUS_M,
    positiveCells: candidates.length,
    distinctOpportunities: kept.length,
    totalExpectedDa: kept.reduce((s, c) => s + Math.round(Number(c.expected_da)), 0),
    clients: Number(meta[0]?.clients ?? 0),
    opportunities,
    heat,
    partners,
  };
}
