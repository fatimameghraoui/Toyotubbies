import { handle, readJson } from "@/lib/server/http";
import { sendReminder } from "@/lib/server/admin-repo";

/** A team member sends an in-app reminder for a late installment. */
export async function POST(request: Request) {
  return handle(async (db) => {
    const body = (await readJson(request)) as { installmentId?: unknown };
    return sendReminder(db, body.installmentId);
  });
}
