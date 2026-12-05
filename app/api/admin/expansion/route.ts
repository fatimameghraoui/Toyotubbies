import type { NextRequest } from "next/server";
import { handle } from "@/lib/server/http";
import { getExpansion, parseAssumptions, parseCategory } from "@/lib/server/expansion-repo";

/**
 * Ranked expansion opportunities (read-only).
 * ?category=telephonie&commissionPct=8&partnershipMonths=12&visitCostDa=8000&plansPerClientMonth=0.5
 * Every parameter is optional; missing or out-of-range values fall back to lib/business.ts.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  return handle((db) => getExpansion(db, parseAssumptions(params), parseCategory(params.get("category"))));
}
