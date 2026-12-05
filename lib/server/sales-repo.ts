// Cashier side (catalogue + sales) and the client's view of a sale (offer). One sale = one product,
// as in Figma M01/M04. The client chooses 3, 4 or 5 months (C07); accepting creates the plan, and the
// down payment (Chargily or balance) then records the purchase transaction (lib/server/payments.ts).
import { and, desc, eq, inArray, lt, sql } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { schema } from "@/lib/db";
import {
  CAISSE_STORE_ID,
  PLAN_MONTHS,
  PRICE_MIN_DA,
  SALE_TTL_MINUTES,
  downPaymentDa,
  monthlyDa,
  newSaleCode,
  type OfferView,
  type PlanMonths,
  type Product,
  type SaleStatus,
  type SaleView,
  type StoreInfo,
} from "@/lib/caisse/types";
import { availableCapDa, offerBlock } from "@/lib/client-side/ledger";
import { buildPlan, todayIso } from "@/lib/mock/client-side";
import { currentClientId } from "./session";
import { seedProductRows } from "@/lib/mock/products";
import { ApiFailure, autoSeedEnabled, loadState } from "./client-repo";
import { seedStoreRows } from "./seed";

const { partnerStores, products, sales, plans, installments } = schema;

// Catalogue ------------------------------------------------------------------------------------

/** Seeds the cashier store and catalogue on an empty database, only when SEED_DEMO_DATA=true. */
async function ensureCatalog(db: Db) {
  if (!autoSeedEnabled()) return;
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(products).where(eq(products.storeId, CAISSE_STORE_ID));
  if (row && row.n > 0) return;
  await db.batch([
    db.insert(partnerStores).values(seedStoreRows()).onConflictDoNothing(),
    db.insert(products).values(seedProductRows()).onConflictDoNothing(),
  ]);
}

export async function getStore(db: Db): Promise<StoreInfo> {
  await ensureCatalog(db);
  const [s] = await db.select().from(partnerStores).where(eq(partnerStores.id, CAISSE_STORE_ID));
  if (!s) throw new ApiFailure(404, "store_not_found", "Magasin introuvable.");
  return { id: s.id, name: s.name, commune: s.commune, maxBasketDa: s.maxBasketDa };
}

function toProduct(p: typeof products.$inferSelect): Product {
  return { id: p.id, name: p.name, category: p.category, priceDa: p.priceDa, stock: p.stock, active: p.active };
}

export async function listProducts(db: Db): Promise<{ store: StoreInfo; products: Product[] }> {
  const store = await getStore(db);
  const rows = await db.select().from(products).where(eq(products.storeId, CAISSE_STORE_ID)).orderBy(products.category, products.name);
  return { store, products: rows.map(toProduct) };
}

type ProductInput = { name?: unknown; category?: unknown; priceDa?: unknown; stock?: unknown; active?: unknown };

function validateProduct(input: ProductInput, store: StoreInfo, partial: boolean) {
  const out: Partial<Omit<Product, "id">> = {};
  if (input.name !== undefined || !partial) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (name.length < 2 || name.length > 80) throw new ApiFailure(400, "invalid_name", "Nom du produit : 2 à 80 caractères.");
    out.name = name;
  }
  if (input.category !== undefined || !partial) {
    const category = typeof input.category === "string" ? input.category.trim() : "";
    if (category.length < 2 || category.length > 40) throw new ApiFailure(400, "invalid_category", "Catégorie : 2 à 40 caractères.");
    out.category = category;
  }
  if (input.priceDa !== undefined || !partial) {
    const price = Number(input.priceDa);
    if (!Number.isInteger(price) || price < PRICE_MIN_DA || price > store.maxBasketDa) {
      throw new ApiFailure(400, "invalid_price", `Prix entre ${PRICE_MIN_DA} et ${store.maxBasketDa} DA (panier max. du magasin).`);
    }
    out.priceDa = price;
  }
  if (input.stock !== undefined || !partial) {
    const stock = Number(input.stock ?? 0);
    if (!Number.isInteger(stock) || stock < 0 || stock > 100_000) throw new ApiFailure(400, "invalid_stock", "Stock invalide.");
    out.stock = stock;
  }
  if (input.active !== undefined) {
    if (typeof input.active !== "boolean") throw new ApiFailure(400, "invalid_active", "`active` doit être un booléen.");
    out.active = input.active;
  }
  return out;
}

export async function createProduct(db: Db, input: ProductInput): Promise<Product> {
  const store = await getStore(db);
  const values = validateProduct(input, store, false) as Omit<Product, "id" | "active">;
  const [row] = await db
    .insert(products)
    .values({ id: crypto.randomUUID(), storeId: CAISSE_STORE_ID, ...values, active: true })
    .returning();
  return toProduct(row);
}

export async function updateProduct(db: Db, id: string, input: ProductInput): Promise<Product> {
  const store = await getStore(db);
  const values = validateProduct(input, store, true);
  const [row] = await db
    .update(products)
    .set({ ...values, updatedAt: new Date() })
    .where(and(eq(products.id, id), eq(products.storeId, CAISSE_STORE_ID)))
    .returning();
  if (!row) throw new ApiFailure(404, "not_found", "Produit introuvable.");
  return toProduct(row);
}

/** Past sales keep their own copy of name and price, so deleting a product never changes history. */
export async function deleteProduct(db: Db, id: string): Promise<{ deleted: true }> {
  const rows = await db
    .delete(products)
    .where(and(eq(products.id, id), eq(products.storeId, CAISSE_STORE_ID)))
    .returning({ id: products.id });
  if (!rows.length) throw new ApiFailure(404, "not_found", "Produit introuvable.");
  return { deleted: true };
}

// Sales ----------------------------------------------------------------------------------------

/** Marks QRs older than their TTL as expired (cheap, runs on every read). */
async function expireOld(db: Db) {
  await db
    .update(sales)
    .set({ status: "expired" })
    .where(and(inArray(sales.status, ["pending", "opened"]), lt(sales.expiresAt, new Date())));
}

async function saleRows(db: Db, where: ReturnType<typeof eq> | undefined, limit = 50) {
  return db
    .select({ sale: sales, downPaidOn: installments.paidOn })
    .from(sales)
    .leftJoin(installments, and(eq(installments.planId, sales.planId), eq(installments.idx, 0)))
    .where(where)
    .orderBy(desc(sales.createdAt))
    .limit(limit);
}

function toSaleView({ sale, downPaidOn }: Awaited<ReturnType<typeof saleRows>>[number]): SaleView {
  const status: SaleStatus = sale.status === "accepted" && downPaidOn ? "paid" : (sale.status as SaleStatus);
  return {
    id: sale.id,
    productId: sale.productId,
    productName: sale.productName,
    priceDa: sale.priceDa,
    downPaymentDa: downPaymentDa(sale.priceDa),
    status,
    months: sale.months,
    planId: sale.planId,
    createdAt: sale.createdAt.toISOString(),
    expiresAt: sale.expiresAt.toISOString(),
  };
}

export async function createSale(
  db: Db,
  input: { productId?: unknown; productName?: unknown; priceDa?: unknown },
): Promise<SaleView> {
  const store = await getStore(db);
  let productId: string | null = null;
  if (typeof input.productId === "string" && input.productId) {
    const [p] = await db
      .select()
      .from(products)
      .where(and(eq(products.id, input.productId), eq(products.storeId, CAISSE_STORE_ID)));
    if (!p) throw new ApiFailure(404, "not_found", "Produit introuvable.");
    if (!p.active) throw new ApiFailure(409, "product_archived", "Ce produit est archivé.");
    if (p.stock <= 0) throw new ApiFailure(409, "out_of_stock", "Produit en rupture de stock.");
    productId = p.id;
  }
  // The cashier may adjust the name/price on M01 (e.g. a size or a discount).
  const { name, priceDa } = validateProduct({ name: input.productName, priceDa: input.priceDa }, store, true) as {
    name: string;
    priceDa: number;
  };
  if (!name || !priceDa) throw new ApiFailure(400, "invalid_body", "Nom et prix du produit requis.");

  for (let attempt = 0; attempt < 3; attempt++) {
    const id = newSaleCode();
    const rows = await db
      .insert(sales)
      .values({
        id,
        storeId: CAISSE_STORE_ID,
        productId,
        productName: name,
        priceDa,
        expiresAt: new Date(Date.now() + SALE_TTL_MINUTES * 60_000),
      })
      .onConflictDoNothing()
      .returning({ id: sales.id });
    if (rows.length) return getSale(db, id);
  }
  throw new ApiFailure(500, "code_collision", "Réessayez.");
}

export async function listSales(db: Db): Promise<{ store: StoreInfo; sales: SaleView[] }> {
  const store = await getStore(db);
  await expireOld(db);
  const rows = await saleRows(db, eq(sales.storeId, CAISSE_STORE_ID), 50);
  return { store, sales: rows.map(toSaleView) };
}

export async function getSale(db: Db, id: string): Promise<SaleView> {
  await expireOld(db);
  const [row] = await saleRows(db, and(eq(sales.id, id), eq(sales.storeId, CAISSE_STORE_ID)) as ReturnType<typeof eq>, 1);
  if (!row) throw new ApiFailure(404, "not_found", "Vente introuvable.");
  return toSaleView(row);
}

export async function cancelSale(db: Db, id: string): Promise<SaleView> {
  const rows = await db
    .update(sales)
    .set({ status: "canceled" })
    .where(and(eq(sales.id, id), eq(sales.storeId, CAISSE_STORE_ID), inArray(sales.status, ["pending", "opened"])))
    .returning({ id: sales.id });
  if (!rows.length) throw new ApiFailure(409, "not_cancelable", "Le client a déjà accepté cette vente.");
  return getSale(db, id);
}

// Client side: the scanned offer ----------------------------------------------------------------

async function loadSaleForClient(db: Db, code: string) {
  await expireOld(db);
  const [row] = await db
    .select({ sale: sales, store: partnerStores })
    .from(sales)
    .innerJoin(partnerStores, eq(sales.storeId, partnerStores.id))
    .where(eq(sales.id, code));
  if (!row) throw new ApiFailure(404, "not_found", "Ce QR ne correspond à aucune vente. Vérifiez la référence.");
  return row;
}

export async function getOffer(db: Db, code: string): Promise<OfferView> {
  const state = await loadState(db);
  const { sale, store } = await loadSaleForClient(db, code);
  // The cashier sees "client en train de consulter".
  if (sale.status === "pending") {
    await db.update(sales).set({ status: "opened", openedAt: new Date() }).where(and(eq(sales.id, code), eq(sales.status, "pending")));
  }
  const view = toSaleView({ sale: { ...sale, status: sale.status === "pending" ? "opened" : sale.status }, downPaidOn: null });
  const [plan] = sale.planId ? await db.select({ id: plans.id }).from(plans).where(eq(plans.id, sale.planId)) : [];
  return {
    id: sale.id,
    storeName: store.name,
    storeCommune: store.commune,
    productName: sale.productName,
    priceDa: sale.priceDa,
    downPaymentDa: downPaymentDa(sale.priceDa),
    options: PLAN_MONTHS.map((months) => ({ months, monthlyDa: monthlyDa(sale.priceDa, months) })),
    status: view.status,
    planId: plan?.id ?? null,
    availableCapDa: availableCapDa(state.plans, state.profile.levelCapDa),
    block: offerBlock(state.plans, state.frozen, sale.priceDa, state.profile.levelCapDa),
  };
}

const BLOCK_MESSAGES = {
  late_installment: "Nouveaux achats en pause : une échéance est en retard.",
  card_frozen: "Votre carte est gelée : réactivez-la depuis l’accueil.",
  cap_exceeded: "Plafond insuffisant pour cet achat.",
} as const;

/** Client accepts: creates the plan (nothing paid yet) and links it to the sale. */
export async function acceptOffer(
  db: Db,
  code: string,
  input: { months?: unknown; consent?: unknown },
): Promise<{ planId: string; downPaymentInstallmentId: string }> {
  if (input.consent !== true) throw new ApiFailure(400, "consent_required", "Le consentement explicite du client est requis.");
  const months = Number(input.months) as PlanMonths;
  if (!PLAN_MONTHS.includes(months)) throw new ApiFailure(400, "invalid_months", "Durée : 3, 4 ou 5 mois.");

  const clientId = await currentClientId();
  const state = await loadState(db, clientId);
  const { sale, store } = await loadSaleForClient(db, code);
  if (sale.status === "accepted") throw new ApiFailure(409, "already_accepted", "Cette vente a déjà été acceptée.");
  if (sale.status === "canceled") throw new ApiFailure(409, "sale_canceled", "Le vendeur a annulé cette vente.");
  if (sale.status === "expired") throw new ApiFailure(409, "sale_expired", "Ce QR a expiré. Demandez-en un nouveau au vendeur.");
  const block = offerBlock(state.plans, state.frozen, sale.priceDa, state.profile.levelCapDa);
  if (block) throw new ApiFailure(409, block, BLOCK_MESSAGES[block]);
  if (sale.productId) {
    const [p] = await db.select({ stock: products.stock }).from(products).where(eq(products.id, sale.productId));
    if (p && p.stock <= 0) throw new ApiFailure(409, "out_of_stock", "Produit en rupture de stock.");
  }

  // Plan id follows the sale reference: QV-7K2P9X -> QI-7K2P9X.
  const plan = buildPlan({
    id: sale.id.replace(/^QV-/, "QI-"),
    storeId: store.id,
    merchant: store.name,
    product: sale.productName,
    totalDa: sale.priceDa,
    months,
    startDate: todayIso(),
  });

  await db.batch([
    db.insert(plans).values({
      id: plan.id,
      clientId,
      storeId: store.id,
      product: plan.product,
      totalDa: plan.totalDa,
      months: plan.months,
      createdOn: todayIso(),
    }),
    db.insert(installments).values(
      plan.installments.map((i) => ({
        id: i.id,
        planId: plan.id,
        idx: i.index,
        dueDate: i.dueDate,
        amountDa: i.amountDa,
        paidOn: null,
        method: null,
      })),
    ),
    db
      .update(sales)
      .set({ status: "accepted", clientId, planId: plan.id, months, acceptedAt: new Date() })
      .where(and(eq(sales.id, code), inArray(sales.status, ["pending", "opened"]))),
    ...(sale.productId
      ? [
          db
            .update(products)
            .set({ stock: sql`greatest(${products.stock} - 1, 0)`, updatedAt: new Date() })
            .where(eq(products.id, sale.productId)),
        ]
      : []),
  ]);
  return { planId: plan.id, downPaymentInstallmentId: plan.installments[0].id };
}
