import { handle } from "@/lib/server/http";
import { getOffer } from "@/lib/server/sales-repo";

/** The offer behind a scanned sale QR (marks the sale "opened" for the cashier). */
export async function GET(_request: Request, ctx: RouteContext<"/api/client/offers/[id]">) {
  return handle(async (db) => getOffer(db, (await ctx.params).id.toUpperCase()));
}
