import { handle, readJson } from "@/lib/server/http";
import { deleteProduct, updateProduct } from "@/lib/server/sales-repo";

export async function PATCH(request: Request, ctx: RouteContext<"/api/caisse/products/[id]">) {
  return handle(async (db) => updateProduct(db, (await ctx.params).id, await readJson(request)));
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/caisse/products/[id]">) {
  return handle(async (db) => deleteProduct(db, (await ctx.params).id));
}
