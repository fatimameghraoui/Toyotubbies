import { handle, readJson } from "@/lib/server/http";
import { setRequestStatus } from "@/lib/server/admin-repo";

/** Mark a client's support request (review / contest / deletion) as handled, or reopen it. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/requests/[id]">) {
  return handle(async (db) => {
    const { id } = await ctx.params;
    const body = (await readJson(request)) as { status?: unknown };
    return setRequestStatus(db, Number(id), body.status);
  });
}
