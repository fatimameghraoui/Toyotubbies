// Shared JSON handling for the route handlers: no DB -> 503 (the UI then falls back to the offline
// demo), business-rule errors -> their status, anything else -> 500 without leaking details.
import { connection, NextResponse } from "next/server";
import { errorCode, getDb, type Db } from "@/lib/db";

const NETWORK_CODES = new Set(["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "UND_ERR_CONNECT_TIMEOUT", "ETIMEDOUT", "ECONNRESET", "UND_ERR_SOCKET"]);
import { ApiFailure } from "./client-repo";

export async function handle<T>(run: (db: Db) => Promise<T>): Promise<NextResponse> {
  await connection(); // always run at request time (never prerendered at build)
  const db = getDb();
  if (!db) {
    return NextResponse.json({ error: "db_unavailable", message: "DATABASE_URL n’est pas configurée." }, { status: 503 });
  }
  try {
    return NextResponse.json(await run(db));
  } catch (err) {
    if (err instanceof ApiFailure) {
      return NextResponse.json({ error: err.code, message: err.message }, { status: err.status });
    }
    const code = errorCode(err);
    if (code && NETWORK_CODES.has(code)) {
      console.error("[api] database unreachable:", code);
      return NextResponse.json(
        { error: "db_unreachable", message: "Base de données injoignable : vérifiez la connexion Internet et réessayez." },
        { status: 503 },
      );
    }
    console.error("[api]", err);
    return NextResponse.json({ error: "server_error", message: "Erreur serveur, réessayez." }, { status: 500 });
  }
}

/** Parses a JSON body; invalid JSON becomes a 400. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    /* fall through */
  }
  throw new ApiFailure(400, "invalid_body", "Corps JSON invalide.");
}
