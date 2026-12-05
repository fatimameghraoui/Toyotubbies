// Postgres schema (Neon) — see docs/contracts.md. Amounts are integer DA; dates are ISO strings.
import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * PostGIS point in WGS 84 (postgis extension, db/migrations/0001). Read back as hex EWKB.
 * The real column is geography(Point,4326), created by the migration. Keep dataType exactly "geography":
 * drizzle-kit introspects extension types by bare name, and any other spelling makes push emit a broken ALTER.
 */
const geography = customType<{ data: string }>({ dataType: () => "geography" });
/** Computed by Postgres from lat/lng, so it cannot drift and the app never writes it. Query with ST_DWithin (GIST). */
const geogFromLatLng = () => geography("geog").generatedAlwaysAs(sql`ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography`);

export const clients = pgTable(
  "clients",
  {
    id: text("id").primaryKey(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    phoneDigits: text("phone_digits").notNull(),
    wilaya: text("wilaya").notNull(),
    levelCapDa: integer("level_cap_da").notNull(),
    balanceDa: integer("balance_da").notNull().default(0),
    frozen: boolean("frozen").notNull().default(false),
    /** Null for accounts created at sign-up: we never guess where a client lives (geog is then null too). */
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    geog: geogFromLatLng(),
  },
  (t) => [index("clients_geog_idx").using("gist", t.geog)],
);

export const partnerStores = pgTable(
  "partner_stores",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    address: text("address").notNull(),
    commune: text("commune").notNull(),
    wilaya: text("wilaya").notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    openingHours: text("opening_hours").notNull(),
    maxBasketDa: integer("max_basket_da").notNull(),
    geog: geogFromLatLng(),
  },
  (t) => [index("partner_stores_geog_idx").using("gist", t.geog)],
);

export const plans = pgTable("plans", {
  id: text("id").primaryKey(),
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  storeId: text("store_id")
    .notNull()
    .references(() => partnerStores.id),
  product: text("product").notNull(),
  totalDa: integer("total_da").notNull(),
  months: integer("months").notNull(),
  createdOn: date("created_on", { mode: "string" }).notNull(),
});

export const installments = pgTable("installments", {
  id: text("id").primaryKey(),
  planId: text("plan_id")
    .notNull()
    .references(() => plans.id, { onDelete: "cascade" }),
  idx: integer("idx").notNull(),
  dueDate: date("due_date", { mode: "string" }).notNull(),
  amountDa: integer("amount_da").notNull(),
  paidOn: date("paid_on", { mode: "string" }),
  method: text("method"),
});

export const transactions = pgTable("transactions", {
  id: text("id").primaryKey(),
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  date: date("date", { mode: "string" }).notNull(),
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  amountDa: integer("amount_da").notNull(),
  type: text("type").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: text("id").primaryKey(),
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  group: text("group").notNull(),
  kind: text("kind").notNull(),
  icon: text("icon").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  timeLabel: text("time_label").notNull(),
  href: text("href").notNull(),
  read: boolean("read").notNull().default(false),
  /** Newest first in the app; seeded rows share one timestamp and fall back to id order. */
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const supportRequests = pgTable(
  "support_requests",
  {
    id: serial("id").primaryKey(),
    clientId: text("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    status: text("status").notNull().default("ouverte"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("support_requests_client_kind").on(t.clientId, t.kind)],
);

/** One Chargily checkout. Settled once (status -> paid) by the webhook or by checking the checkout. */
export const payments = pgTable("payments", {
  id: text("id").primaryKey(),
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  /** "installment" (incl. down payment, idx 0) or "topup". */
  kind: text("kind").notNull(),
  installmentId: text("installment_id").references(() => installments.id, { onDelete: "cascade" }),
  amountDa: integer("amount_da").notNull(),
  /** Method chosen in Qist; the client may switch it on Chargily's page. */
  method: text("method").notNull(),
  provider: text("provider").notNull().default("chargily"),
  livemode: boolean("livemode").notNull().default(false),
  checkoutId: text("checkout_id").unique(),
  checkoutUrl: text("checkout_url"),
  /** pending | paid | failed | canceled */
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
});

/** Store catalogue, managed from the cashier side (/caisse/produits). */
export const products = pgTable("products", {
  id: text("id").primaryKey(),
  storeId: text("store_id")
    .notNull()
    .references(() => partnerStores.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  category: text("category").notNull(),
  priceDa: integer("price_da").notNull(),
  stock: integer("stock").notNull().default(0),
  /** Archived products stay in past sales but can no longer be sold. */
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * A sale opened at the cashier: shown as a QR, scanned by the client, accepted (-> plan).
 * Status: pending -> opened (client viewing) -> accepted ; or canceled / expired.
 * "Paid" is derived from the plan's down payment (installment idx 0).
 */
export const sales = pgTable("sales", {
  /** Short reference printed under the QR, e.g. "QV-7K2P9X". */
  id: text("id").primaryKey(),
  storeId: text("store_id")
    .notNull()
    .references(() => partnerStores.id, { onDelete: "cascade" }),
  productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: text("product_name").notNull(),
  priceDa: integer("price_da").notNull(),
  status: text("status").notNull().default("pending"),
  clientId: text("client_id").references(() => clients.id, { onDelete: "set null" }),
  planId: text("plan_id").references(() => plans.id, { onDelete: "set null" }),
  months: integer("months"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  openedAt: timestamp("opened_at", { withTimezone: true }),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
});

/**
 * Expansion engine output (docs/admin-expansion-engine.md §10, scored on a 250 m grid).
 * One row per (cell, category); rewritten wholesale by scripts/score-grid.ts. Created by db/migrations/0002.
 */
export const expansionGrid = pgTable(
  "expansion_grid",
  {
    cellId: text("cell_id").notNull(),
    category: text("category").notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    geog: geogFromLatLng(),
    /** Distance-decayed count of clients with no partner of this category within 1 km. */
    dK: doublePrecision("d_k").notNull(),
    partners1km: integer("partners_1km").notNull(),
    acqCostDa: doublePrecision("acq_cost_da").notNull(),
    basketDa: doublePrecision("basket_da"),
    /** Expected monthly contribution in DA (model estimate, assumption-driven). */
    expectedDa: doublePrecision("expected_da"),
    scoredAt: timestamp("scored_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("expansion_grid_cell_category").on(t.cellId, t.category),
    index("expansion_grid_geog_idx").using("gist", t.geog),
    index("expansion_grid_expected_idx").on(t.category, t.expectedDa.desc()),
  ],
);
