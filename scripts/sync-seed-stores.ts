// Makes the database match the demo seed in lib/mock/stores.ts: the 12 st-* partner stores (name,
// category, address, commune, coordinates) and the demo-amina client position (DEMO_POSITION).
// Only updates existing rows; never inserts. Dry run by default.
//
//   node --env-file=.env.local scripts/sync-seed-stores.ts            # preview
//   node --env-file=.env.local scripts/sync-seed-stores.ts --apply    # write, in one transaction
import { neon } from "@neondatabase/serverless";
// Explicit .ts extension: Node runs this script directly (type stripping), without a bundler.
import { DEMO_POSITION, seedStores } from "../lib/mock/stores.ts";

const DEMO_CLIENT_ID = "demo-amina";
const GAP = { commune: "Bab Ezzouar", category: "telephonie" }; // must stay empty

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (run with --env-file=.env.local)");
const sql = neon(url);

type StoreRow = { id: string; name: string; category: string; address: string; commune: string; lat: number; lng: number };

const [dbStores, [client]] = (await sql.transaction(
  [
    sql.query("SELECT id, name, category, address, commune, lat, lng FROM partner_stores ORDER BY id"),
    sql.query("SELECT id, lat, lng FROM clients WHERE id = $1", [DEMO_CLIENT_ID]),
  ],
  { readOnly: true },
)) as [StoreRow[], { id: string; lat: number; lng: number }[]];

const byId = new Map(dbStores.map((s) => [s.id, s]));
const missing = seedStores.filter((s) => !byId.has(s.id)).map((s) => s.id);
if (missing.length) throw new Error(`seed stores missing from the database (this script never inserts): ${missing}`);
if (!client) throw new Error(`${DEMO_CLIENT_ID} missing from the database`);

// The whole table after the change must keep the gap, including the stores this script does not touch.
const after = dbStores.map((s) => seedStores.find((x) => x.id === s.id) ?? s);
const breaking = after.filter((s) => s.commune === GAP.commune && s.category === GAP.category);
if (breaking.length) throw new Error(`would break the ${GAP.category} gap in ${GAP.commune}: ${breaking.map((s) => s.id)}`);

console.log("\nPARTNER STORES (st-*) · before → after");
console.table(
  seedStores.map((s) => {
    const d = byId.get(s.id)!;
    return {
      id: s.id,
      category: d.category === s.category ? s.category : `${d.category} → ${s.category}`,
      commune: `${d.commune} → ${s.commune}`,
      address: d.address === s.address ? s.address : `${d.address} → ${s.address}`,
      "lat, lng": `${d.lat}, ${d.lng} → ${s.lat}, ${s.lng}`,
    };
  }),
);
console.log(`${DEMO_CLIENT_ID}: ${client.lat}, ${client.lng} → ${DEMO_POSITION.lat}, ${DEMO_POSITION.lng}`);

console.log("\nMIX PER ZONE AFTER (all partner stores)");
const zones = [...new Set(after.map((s) => s.commune))].sort();
console.table(
  zones.map((z) => {
    const inZone = after.filter((s) => s.commune === z);
    return { zone: z, stores: inZone.length, categories: [...new Set(inZone.map((s) => s.category))].sort().join(", ") };
  }),
);

if (!process.argv.includes("--apply")) {
  console.log("\nDry run: nothing written. Re-run with --apply to write.");
  process.exit(0);
}

await sql.transaction([
  ...seedStores.map(
    (s) => sql`UPDATE partner_stores SET name = ${s.name}, category = ${s.category}, address = ${s.address},
                 commune = ${s.commune}, wilaya = ${s.wilaya}, lat = ${s.lat}, lng = ${s.lng} WHERE id = ${s.id}`,
  ),
  sql`UPDATE clients SET lat = ${DEMO_POSITION.lat}, lng = ${DEMO_POSITION.lng} WHERE id = ${DEMO_CLIENT_ID}`,
]);
console.log(`\nApplied: ${seedStores.length} stores and ${DEMO_CLIENT_ID} updated.`);
