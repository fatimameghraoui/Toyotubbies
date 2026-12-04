import { loadState } from "@/lib/server/client-repo";
import { handle } from "@/lib/server/http";

export async function GET() {
  return handle((db) => loadState(db));
}
