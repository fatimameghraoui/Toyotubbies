import { ApiFailure, setFrozen } from "@/lib/server/client-repo";
import { handle, readJson } from "@/lib/server/http";

export async function POST(request: Request) {
  return handle(async (db) => {
    const { frozen } = await readJson(request);
    if (typeof frozen !== "boolean") throw new ApiFailure(400, "invalid_body", "`frozen` doit être un booléen.");
    return setFrozen(db, frozen);
  });
}
