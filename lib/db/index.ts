// Server code only: imported from route handlers (app/api), never from client components.
import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Db = NeonHttpDatabase<typeof schema>;

// Unstable networks (venue Wi-Fi, mobile data) sometimes fail DNS or the TCP connect to Neon. Those
// errors happen BEFORE the query is sent, so retrying cannot apply a write twice. Anything else
// (SQL errors, a dropped connection mid-request) is not retried.
const RETRYABLE = new Set(["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "UND_ERR_CONNECT_TIMEOUT", "ETIMEDOUT"]);
const RETRIES = 2;

export function errorCode(err: unknown): string | undefined {
  let e: unknown = err;
  // Drizzle error -> cause NeonDbError -> sourceError TypeError("fetch failed") -> cause { code }
  for (let depth = 0; e && depth < 6; depth++) {
    const x = e as { code?: unknown; cause?: unknown; sourceError?: unknown };
    if (typeof x.code === "string") return x.code;
    e = x.sourceError ?? x.cause;
  }
  return undefined;
}

neonConfig.fetchFunction = async (input: RequestInfo | URL, init?: RequestInit) => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(input, init);
    } catch (err) {
      const code = errorCode(err);
      if (attempt >= RETRIES || !code || !RETRYABLE.has(code)) throw err;
      console.warn(`[db] ${code}, retry ${attempt + 1}/${RETRIES}`);
      await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
    }
  }
};

let db: Db | null = null;

/** Neon over HTTP (works on serverless). Returns null when DATABASE_URL is not configured. */
export function getDb(): Db | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  db ??= drizzle(neon(url), { schema });
  return db;
}

export { schema };
