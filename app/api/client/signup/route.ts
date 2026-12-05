import { createAccount } from "@/lib/server/client-repo";
import { handle, readJson } from "@/lib/server/http";

export async function POST(request: Request) {
  return handle(async (db) => createAccount(db, await readJson(request)));
}
