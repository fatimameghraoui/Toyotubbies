import { handle } from "@/lib/server/http";
import { getOverview } from "@/lib/server/admin-repo";

/** CEO console analytics, computed live from Neon. */
export async function GET() {
  return handle((db) => getOverview(db));
}
