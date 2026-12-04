import { resetDemo } from "@/lib/server/client-repo";
import { handle } from "@/lib/server/http";

export async function POST() {
  return handle((db) => resetDemo(db));
}
