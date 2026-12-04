import { handle, readJson } from "@/lib/server/http";
import { createProduct, listProducts } from "@/lib/server/sales-repo";

export async function GET() {
  return handle((db) => listProducts(db));
}

export async function POST(request: Request) {
  return handle(async (db) => createProduct(db, await readJson(request)));
}
