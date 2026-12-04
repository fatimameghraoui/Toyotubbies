import { handle } from "@/lib/server/http";
import { getSale } from "@/lib/server/sales-repo";

/** Live status for the QR screen: pending -> opened -> accepted -> paid. */
export async function GET(_request: Request, ctx: RouteContext<"/api/caisse/sales/[id]">) {
  return handle(async (db) => getSale(db, (await ctx.params).id.toUpperCase()));
}
