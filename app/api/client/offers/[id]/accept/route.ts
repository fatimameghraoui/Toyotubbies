import { handle, readJson } from "@/lib/server/http";
import { acceptOffer } from "@/lib/server/sales-repo";

/** Client accepts the sale with a duration (3/4/5 months) and explicit consent -> plan created. */
export async function POST(request: Request, ctx: RouteContext<"/api/client/offers/[id]/accept">) {
  return handle(async (db) => {
    const { id } = await ctx.params;
    const body = await readJson(request);
    return acceptOffer(db, id.toUpperCase(), body);
  });
}
