import { SUPPORT_REQUESTS, type SupportRequest } from "@/lib/client-side/state";
import { ApiFailure, addRequest } from "@/lib/server/client-repo";
import { handle, readJson } from "@/lib/server/http";

export async function POST(request: Request) {
  return handle(async (db) => {
    const { kind } = await readJson(request);
    if (!SUPPORT_REQUESTS.includes(kind as SupportRequest)) throw new ApiFailure(400, "invalid_kind", "Type de demande invalide.");
    return addRequest(db, kind as SupportRequest);
  });
}
