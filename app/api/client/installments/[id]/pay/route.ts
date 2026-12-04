import { payInstallmentFromBalance } from "@/lib/server/client-repo";
import { handle } from "@/lib/server/http";

/** Pays an installment from the Qist balance. Card payments: POST /api/client/payments (Chargily). */
export async function POST(_request: Request, ctx: RouteContext<"/api/client/installments/[id]/pay">) {
  return handle(async (db) => {
    const { id } = await ctx.params;
    return payInstallmentFromBalance(db, id);
  });
}
