import { openAccount } from "@/lib/server/client-repo";
import { handle, readJson } from "@/lib/server/http";

export async function POST(request: Request) {
  return handle(async (db) => openAccount(db, await readJson(request)));
}
