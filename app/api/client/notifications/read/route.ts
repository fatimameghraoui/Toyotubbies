import { ApiFailure, markNotificationsRead } from "@/lib/server/client-repo";
import { handle, readJson } from "@/lib/server/http";

export async function POST(request: Request) {
  return handle(async (db) => {
    const { ids } = await readJson(request);
    if (!Array.isArray(ids) || !ids.every((i) => typeof i === "string")) {
      throw new ApiFailure(400, "invalid_body", "`ids` doit être une liste.");
    }
    return markNotificationsRead(db, ids);
  });
}
