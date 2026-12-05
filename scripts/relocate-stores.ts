// SYNTHETIC DEMO DATA. Moves the 10 partner_stores into three Algiers zones with fictional names,
// a category per store, a matching product, and real street names of the right commune.
// Each new product keeps the exact price of the sale already recorded for it, so plan totals and
// installments do not change; only product/store names are rewritten wherever they appear as text.
// Dry run by default (prints before/after, writes nothing).
//
//   node --env-file=.env.local scripts/relocate-stores.ts            # preview
//   node --env-file=.env.local scripts/relocate-stores.ts --apply    # write, in one transaction
import { neon } from "@neondatabase/serverless";

type Zone = "Alger Centre" | "Bab Ezzouar" | "Chéraga";
// Only categories the client map already knows (lib/mock/stores.ts StoreCategory).
type Category = "electromenager" | "telephonie" | "meubles" | "mode" | "informatique" | "optique";

const ZONES: Record<Zone, { lat: number; lng: number }> = {
  "Alger Centre": { lat: 36.7538, lng: 3.0588 },
  "Bab Ezzouar": { lat: 36.7169, lng: 3.1836 },
  Chéraga: { lat: 36.7672, lng: 2.9558 },
};
const SCATTER = 0.008;

type Target = {
  id: string;
  zone: Zone;
  category: Category;
  name: string;
  address: string;
  product: { id: string; name: string; priceDa: number };
};

// 4 / 3 / 3, a different mix per zone, no telephonie in Bab Ezzouar (deliberate gap).
// Prices are plausible estimates for Algiers retail, NOT market-checked; each equals the existing sale price.
const PLAN: Target[] = [
  { id: "store_07", zone: "Alger Centre", category: "mode", name: "Atelier Lina", address: "Rue Didouche Mourad",
    product: { id: "prod_07", name: "Abaya brodée", priceDa: 14_000 } },
  { id: "store_02", zone: "Alger Centre", category: "telephonie", name: "Signal Mobile", address: "Rue Larbi Ben M'hidi",
    product: { id: "prod_02", name: "Smartphone 6,5\" 64 Go", priceDa: 15_900 } },
  { id: "store_05", zone: "Alger Centre", category: "electromenager", name: "Foyer Électro", address: "Boulevard Mohamed V",
    product: { id: "prod_05", name: "Friteuse sans huile 4 L", priceDa: 9_900 } },
  { id: "store_08", zone: "Alger Centre", category: "optique", name: "Optique Mirad", address: "Rue Ali Boumendjel",
    product: { id: "prod_08", name: "Lunettes de vue progressives (monture + verres)", priceDa: 36_000 } },
  { id: "store_01", zone: "Bab Ezzouar", category: "electromenager", name: "Dar Électro", address: "Cité 5 Juillet",
    product: { id: "prod_01", name: "Four électrique 45 L", priceDa: 24_900 } },
  { id: "store_04", zone: "Bab Ezzouar", category: "informatique", name: "Octet Informatique", address: "Quartier des Affaires",
    product: { id: "prod_04", name: "Imprimante multifonction jet d'encre", priceDa: 18_000 } },
  { id: "store_06", zone: "Bab Ezzouar", category: "meubles", name: "Bois & Salon", address: "Cité Smaïl Yefsah",
    product: { id: "prod_06", name: "Table basse en bois massif", priceDa: 19_800 } },
  { id: "store_03", zone: "Chéraga", category: "telephonie", name: "Réseau Phone", address: "Route de Bouchaoui",
    product: { id: "prod_03", name: "Smartphone 6,7\" 128 Go", priceDa: 29_500 } },
  { id: "store_09", zone: "Chéraga", category: "meubles", name: "Atelier du Cèdre", address: "Route de Ouled Fayet",
    product: { id: "prod_09", name: "Commode 6 tiroirs", priceDa: 27_000 } },
  { id: "store_10", zone: "Chéraga", category: "optique", name: "Vue Claire Optique", address: "Route de Dely Ibrahim",
    product: { id: "prod_10", name: "Lunettes de vue anti-reflet (monture + verres)", priceDa: 22_000 } },
];

/** Deterministic PRNG (mulberry32) so the preview and the apply produce the same coordinates. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20261204);
const jitter = (v: number) => Math.round((v + (rand() * 2 - 1) * SCATTER) * 1e4) / 1e4;
const targets = PLAN.map((p) => ({ ...p, lat: jitter(ZONES[p.zone].lat), lng: jitter(ZONES[p.zone].lng) }));

// ---- guard the plan itself
const ids = new Set(PLAN.map((p) => p.id));
if (ids.size !== 10) throw new Error("PLAN must list 10 distinct stores");
if (PLAN.some((p) => p.zone === "Bab Ezzouar" && p.category === "telephonie")) throw new Error("gap violated");
const mixes = (Object.keys(ZONES) as Zone[]).map((z) => PLAN.filter((p) => p.zone === z).map((p) => p.category).sort().join(","));
if (new Set(mixes).size !== 3) throw new Error("each zone needs a different mix");

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (run with --env-file=.env.local)");
const sql = neon(url);

type StoreRow = { id: string; name: string; category: string; address: string; commune: string; wilaya: string; lat: number; lng: number; max_basket_da: number };
type ProductRow = { id: string; store_id: string; name: string; category: string; price_da: number };
type SaleRow = { id: string; product_id: string | null; product_name: string; price_da: number; plan_id: string | null };
type TextRow = { tbl: string; id: string; a: string; b: string };

const [stores, products, sales, texts] = (await sql.transaction(
  [
    sql.query("select id, name, category, address, commune, wilaya, lat, lng, max_basket_da from partner_stores order by id"),
    sql.query("select id, store_id, name, category, price_da from products order by id"),
    sql.query("select id, product_id, product_name, price_da, plan_id from sales order by id"),
    sql.query(
      `select 'transactions' tbl, id, title a, detail b from transactions
       union all select 'notifications', id, title, body from notifications order by 1, 2`,
    ),
  ],
  { readOnly: true },
)) as [StoreRow[], ProductRow[], SaleRow[], TextRow[]];

// ---- guard the data: same stores, one product per store, sale prices equal the new product prices
const storeById = new Map(stores.map((s) => [s.id, s]));
const productById = new Map(products.map((p) => [p.id, p]));
const problems: string[] = [];
if (stores.length !== 10 || stores.some((s) => !ids.has(s.id))) problems.push("store ids differ from plan");
for (const t of targets) {
  const p = productById.get(t.product.id);
  if (!p || p.store_id !== t.id) problems.push(`${t.product.id} is not the product of ${t.id}`);
  if (products.filter((x) => x.store_id === t.id).length !== 1) problems.push(`${t.id} must have exactly one product`);
  if (t.product.priceDa > (storeById.get(t.id)?.max_basket_da ?? 0)) problems.push(`${t.product.id} above store basket cap`);
  for (const s of sales.filter((s) => s.product_id === t.product.id))
    if (s.price_da !== t.product.priceDa) problems.push(`${s.id} price ${s.price_da} ≠ new product price ${t.product.priceDa}`);
}
if (problems.length) throw new Error(`refusing to continue:\n  ${problems.join("\n  ")}`);

// ---- text rewrites: old product name -> new, old store name -> new (longest first)
const renames: [string, string][] = targets
  .flatMap((t): [string, string][] => [
    [productById.get(t.product.id)!.name, t.product.name],
    [storeById.get(t.id)!.name, t.name],
  ])
  .filter(([a, b]) => a !== b)
  .sort((x, y) => y[0].length - x[0].length);
const rewrite = (s: string) => renames.reduce((acc, [a, b]) => acc.split(a).join(b), s);
const textChanges = texts
  .map((r) => ({ ...r, a2: rewrite(r.a), b2: rewrite(r.b) }))
  .filter((r) => r.a2 !== r.a || r.b2 !== r.b);

// ---- preview
console.log("\nSTORES · before → after");
console.table(
  targets.map((t) => {
    const s = storeById.get(t.id)!;
    return {
      id: t.id,
      name: `${s.name} → ${t.name}`,
      category: `${s.category} → ${t.category}`,
      "address, commune": `${t.address}, ${t.zone}`,
      "was": `${s.address}, ${s.commune} (${s.wilaya})`,
      "lat, lng": `${t.lat}, ${t.lng}`,
    };
  }),
);

console.log("\nPRODUCTS · before → after (price unchanged = existing sale price)");
console.table(
  targets.map((t) => {
    const p = productById.get(t.product.id)!;
    return { id: p.id, store: t.name, before: `${p.name} (${p.category})`, after: `${t.product.name} (${t.category})`, price_da: t.product.priceDa };
  }),
);

const productAfter = new Map(targets.map((t) => [t.product.id, t.product.name]));
console.log("\nSALES / PLANS · product name rewritten (amounts untouched)");
console.table(sales.map((s) => ({ sale: s.id, plan: s.plan_id, before: s.product_name, after: (s.product_id && productAfter.get(s.product_id)) ?? s.product_name })));

console.log(`\nTRANSACTIONS / NOTIFICATIONS · ${textChanges.length} text rows rewritten`);
console.table(textChanges.map((r) => ({ table: r.tbl, id: r.id, before: `${r.a} | ${r.b}`, after: `${r.a2} | ${r.b2}` })));

console.log("\nMIX PER ZONE");
console.table(
  (Object.keys(ZONES) as Zone[]).map((z) => ({ zone: z, stores: PLAN.filter((p) => p.zone === z).length, categories: PLAN.filter((p) => p.zone === z).map((p) => p.category).join(", ") })),
);

if (!process.argv.includes("--apply")) {
  console.log("\nDry run: nothing written. Re-run with --apply to write.");
  process.exit(0);
}

// ---- apply, all or nothing
await sql.transaction([
  ...targets.map(
    (t) => sql`update partner_stores set name = ${t.name}, category = ${t.category}, address = ${t.address},
                 commune = ${t.zone}, wilaya = 'Alger', lat = ${t.lat}, lng = ${t.lng} where id = ${t.id}`,
  ),
  ...targets.map(
    (t) => sql`update products set name = ${t.product.name}, category = ${t.category}, price_da = ${t.product.priceDa},
                 updated_at = now() where id = ${t.product.id}`,
  ),
  ...targets.map((t) => sql`update sales set product_name = ${t.product.name} where product_id = ${t.product.id}`),
  ...targets.map(
    (t) => sql`update plans set product = ${t.product.name} where id in (select plan_id from sales where product_id = ${t.product.id})`,
  ),
  ...textChanges.map((r) =>
    r.tbl === "transactions"
      ? sql`update transactions set title = ${r.a2}, detail = ${r.b2} where id = ${r.id}`
      : sql`update notifications set title = ${r.a2}, body = ${r.b2} where id = ${r.id}`,
  ),
]);
console.log(`\nApplied: ${targets.length} stores, ${targets.length} products, sales/plans names, ${textChanges.length} text rows.`);
