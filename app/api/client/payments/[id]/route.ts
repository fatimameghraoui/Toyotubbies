import { handle } from "@/lib/server/http";
import { getPayment } from "@/lib/server/payments";

/** Payment status (checks Chargily while pending and settles a paid checkout). */
export async function GET(_request: Request, ctx: RouteContext<"/api/client/payments/[id]">) {
  return handle(async (db) => {
    const { id } = await ctx.params;
    return getPayment(db, id);
  });
}
