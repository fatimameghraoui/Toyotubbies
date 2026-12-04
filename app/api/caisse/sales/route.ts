import { handle, readJson } from "@/lib/server/http";
import { createSale, listSales } from "@/lib/server/sales-repo";

export async function GET() {
  return handle((db) => listSales(db));
}

/** Opens a sale (product + price) -> the cashier shows its QR to the client. */
export async function POST(request: Request) {
  return handle(async (db) => createSale(db, await readJson(request)));
}
