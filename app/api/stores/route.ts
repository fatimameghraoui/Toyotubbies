import type { NextRequest } from "next/server";
import { listStores } from "@/lib/server/client-repo";
import { handle } from "@/lib/server/http";
import { DEMO_POSITION, withDistances, type PartnerStore, type StoreCategory } from "@/lib/mock/stores";

const CATEGORIES: StoreCategory[] = ["electromenager", "mode", "meubles", "telephonie", "informatique", "optique"];

/** Partner stores sorted by distance from ?lat&lng (defaults to the demo position, Alger Centre). */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  const from =
    Number.isFinite(lat) && Number.isFinite(lng) && params.has("lat") && params.has("lng") ? { lat, lng } : DEMO_POSITION;
  const category = params.get("category") as StoreCategory | null;
  return handle(async (db) => {
    const rows = await listStores(db);
    const stores = withDistances(rows as PartnerStore[], from, {
      category: category && CATEGORIES.includes(category) ? category : null,
      q: params.get("q"),
    });
    return { stores };
  });
}
