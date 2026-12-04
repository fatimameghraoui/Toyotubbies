import { handle } from "@/lib/server/http";
import { handleWebhook } from "@/lib/server/payments";

/** Chargily webhook. The raw body is needed to verify the HMAC signature. */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("signature");
  return handle((db) => handleWebhook(db, raw, signature));
}
