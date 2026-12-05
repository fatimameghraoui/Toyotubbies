// Read-only data audit of the Neon database in DATABASE_URL.
// Every query runs inside a READ ONLY transaction, so Postgres itself rejects any write.
//
//   node --env-file=.env.local scripts/audit.ts             # audit report
//   node --env-file=.env.local scripts/audit.ts --schema    # + column / constraint / index dump
//   node --env-file=.env.local scripts/audit.ts --samples   # + 5 sample rows per table
import { neon } from "@neondatabase/serverless";

const TABLES = ["partner_stores", "clients", "products", "sales", "plans"] as const;

// Rough bounding box of Algeria (degrees).
const LAT = { min: 18, max: 37 };
const LNG = { min: -9, max: 12 };

type Row = Record<string, unknown>;

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set (run with --env-file=.env.local).");
  process.exit(1);
}
const sql = neon(url);

/** Run queries in one read-only, repeatable-read transaction (a consistent snapshot). */
async function readOnly(queries: string[]): Promise<Row[][]> {
  return (await sql.transaction(
    queries.map((q) => sql.query(q)),
    { readOnly: true, isolationLevel: "RepeatableRead" },
  )) as Row[][];
}

function section(title: string) {
  console.log(`\n${"=".repeat(72)}\n${title}\n${"=".repeat(72)}`);
}

const inBox = (lat: number, lng: number) => lat >= LAT.min && lat <= LAT.max && lng >= LNG.min && lng <= LNG.max;

async function dumpSchema() {
  const list = TABLES.map((t) => `'${t}'`).join(",");
  const [cols, cons, idx] = await readOnly([
    `select table_name, column_name, data_type, is_nullable, column_default
       from information_schema.columns
      where table_schema = 'public' and table_name in (${list})
      order by table_name, ordinal_position`,
    `select conrelid::regclass::text as table_name, conname, pg_get_constraintdef(oid) as definition
       from pg_constraint
      where connamespace = 'public'::regnamespace and conrelid::regclass::text in (${list})
      order by 1, 2`,
    `select tablename as table_name, indexname, indexdef
       from pg_indexes where schemaname = 'public' and tablename in (${list})
      order by 1, 2`,
  ]);
  for (const t of TABLES) {
    section(`SCHEMA · ${t}`);
    console.table(
      cols.filter((c) => c.table_name === t).map(({ column_name, data_type, is_nullable, column_default }) => ({
        column: column_name,
        type: data_type,
        nullable: is_nullable,
        default: column_default ?? "",
      })),
    );
    for (const c of cons.filter((c) => c.table_name === t)) console.log(`  constraint ${c.conname}: ${c.definition}`);
    for (const i of idx.filter((i) => i.table_name === t)) console.log(`  index      ${i.indexdef}`);
  }
}

async function dumpSamples() {
  const results = await readOnly(TABLES.map((t) => `select * from ${t} order by random() limit 5`));
  TABLES.forEach((t, i) => {
    section(`SAMPLE · ${t} (5 random rows)`);
    console.table(results[i]);
  });
}

async function audit() {
  const [counts, stores, wilayas, communeCol, categories, salesStats, salesNulls, salesRows] = await readOnly([
    `select (select count(*) from partner_stores)::int as partner_stores,
            (select count(*) from clients)::int as clients,
            (select count(*) from products)::int as products,
            (select count(*) from sales)::int as sales,
            (select count(*) from plans)::int as plans`,
    `select id, name, wilaya, lat, lng from partner_stores order by id`,
    `select wilaya, count(*)::int as n from clients group by wilaya order by n desc, wilaya`,
    `select count(*)::int as n from information_schema.columns
      where table_schema = 'public' and table_name = 'clients' and column_name = 'commune'`,
    `select category, count(*)::int as n,
            count(*) filter (where active)::int as active
       from products group by category order by n desc, category`,
    `select count(price_da)::int as n,
            min(price_da) as min, max(price_da) as max,
            percentile_cont(0.5) within group (order by price_da) as median,
            percentile_cont(0.25) within group (order by price_da) as q1,
            percentile_cont(0.75) within group (order by price_da) as q3,
            round(avg(price_da))::int as mean
       from sales`,
    `select count(*) filter (where price_da is null)::int as price_da,
            count(*) filter (where product_id is null)::int as product_id,
            count(*) filter (where client_id is null)::int as client_id,
            count(*) filter (where plan_id is null)::int as plan_id,
            count(*) filter (where months is null)::int as months,
            count(*) filter (where opened_at is null)::int as opened_at,
            count(*) filter (where accepted_at is null)::int as accepted_at,
            count(*) filter (where status in ('accepted') and (plan_id is null or client_id is null or months is null))::int
              as accepted_missing_links
       from sales`,
    `select s.id, s.product_name, s.price_da, s.status, ps.max_basket_da
       from sales s join partner_stores ps on ps.id = s.store_id`,
  ]);

  section("ROW COUNTS");
  console.table(counts);

  // ---------------------------------------------------------------- partner_stores
  section(`PARTNER_STORES · coordinates (Algeria box: lat ${LAT.min}..${LAT.max}, lng ${LNG.min}..${LNG.max})`);
  const coord = (r: Row) => ({ lat: r.lat === null ? null : Number(r.lat), lng: r.lng === null ? null : Number(r.lng) });
  const nullOrZero = stores.filter((r) => {
    const { lat, lng } = coord(r);
    return lat === null || lng === null || lat === 0 || lng === 0;
  });
  const swapped = stores.filter((r) => {
    const { lat, lng } = coord(r);
    return lat !== null && lng !== null && !inBox(lat, lng) && inBox(lng, lat);
  });
  const outside = stores.filter((r) => {
    const { lat, lng } = coord(r);
    return lat !== null && lng !== null && !(lat === 0 || lng === 0) && !inBox(lat, lng) && !swapped.includes(r);
  });
  console.log(`  null or zero lat/lng : ${nullOrZero.length}`);
  if (nullOrZero.length) console.table(nullOrZero);
  console.log(`  looks swapped        : ${swapped.length}`);
  if (swapped.length) console.table(swapped);
  console.log(`  outside Algeria      : ${outside.length}`);
  if (outside.length) console.table(outside);

  // ---------------------------------------------------------------- clients
  section("CLIENTS · wilaya / commune");
  console.table(wilayas);
  console.log(
    communeCol[0].n
      ? "  (commune column present — add a breakdown)"
      : "  clients has NO commune column (only wilaya); nothing to count.",
  );

  // ---------------------------------------------------------------- products
  section("PRODUCTS · categories");
  console.table(categories);

  // ---------------------------------------------------------------- sales
  section("SALES · price_da (amount, DA)");
  const st = salesStats[0];
  console.table([st]);
  console.log("  nulls per column (product/client/plan/months/opened/accepted are nullable by design until the sale progresses):");
  console.table(salesNulls);

  const q1 = Number(st.q1 ?? 0);
  const q3 = Number(st.q3 ?? 0);
  const iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr;
  const hi = q3 + 1.5 * iqr;
  const iqrOutliers = salesRows.filter((r) => Number(r.price_da) < lo || Number(r.price_da) > hi);
  // Business rules from lib/caisse/types.ts (PRICE_MIN_DA) and the store's basket cap.
  const ruleBreaks = salesRows.filter((r) => Number(r.price_da) < 1000 || Number(r.price_da) > Number(r.max_basket_da));
  console.log(`  IQR outliers (outside ${lo}..${hi} DA): ${iqrOutliers.length}`);
  if (iqrOutliers.length) console.table(iqrOutliers);
  console.log(`  business-rule breaks (< 1000 DA or > store max_basket_da): ${ruleBreaks.length}`);
  if (ruleBreaks.length) console.table(ruleBreaks);
}

const args = new Set(process.argv.slice(2));
if (args.has("--schema")) await dumpSchema();
if (args.has("--samples")) await dumpSamples();
await audit();
