import { handle } from "@/lib/server/http";
import { cancelSale } from "@/lib/server/sales-repo";

export async function POST(_request: Request, ctx: RouteContext<"/api/caisse/sales/[id]/cancel">) {
  return handle(async (db) => cancelSale(db, (await ctx.params).id.toUpperCase()));
}
