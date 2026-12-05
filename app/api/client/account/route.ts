import { deleteOwnAccount } from "@/lib/server/client-repo";
import { handle } from "@/lib/server/http";

export async function DELETE() {
  return handle((db) => deleteOwnAccount(db));
}
