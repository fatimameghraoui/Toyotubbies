// Runs one hand-written SQL migration from db/migrations in a single transaction (all or nothing).
// Dry run by default: prints the statements and writes nothing.
//
//   node --env-file=.env.local scripts/migrate.ts db/migrations/0001_postgis_geography.sql
//   node --env-file=.env.local scripts/migrate.ts db/migrations/0001_postgis_geography.sql --apply
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const file = process.argv.slice(2).find((a) => a.endsWith(".sql"));
if (!file) throw new Error("usage: scripts/migrate.ts <file.sql> [--apply]");

// Statements end with ";" at end of line. Fine for plain DDL; not for function bodies ($$ … $$).
const statements = readFileSync(file, "utf8")
  .split("\n")
  .filter((l) => !l.trimStart().startsWith("--"))
  .join("\n")
  .split(/;\s*$/m)
  .map((s) => s.trim())
  .filter(Boolean);

console.log(`${file}: ${statements.length} statements\n`);
statements.forEach((s, i) => console.log(`-- [${i + 1}]\n${s};\n`));

if (!process.argv.includes("--apply")) {
  console.log("Dry run: nothing written. Re-run with --apply to execute.");
  process.exit(0);
}

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (run with --env-file=.env.local)");
const sql = neon(url);
await sql.transaction(statements.map((s) => sql.query(s)));
console.log("Applied.");
