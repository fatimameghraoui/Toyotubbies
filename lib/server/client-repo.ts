// Server-side data access for the demo client. Business rules come from lib/client-side/ledger.ts so
// the API enforces exactly what the UI shows. Neon's HTTP driver has no interactive transactions:
// multi-row writes use db.batch (sent as one transaction).
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { schema } from "@/lib/db";
import { findInstallment } from "@/lib/client-side/ledger";
import type { ClientState, SupportRequest } from "@/lib/client-side/state";
import { todayIso, demoClient, type ClientNotification, type Plan, type TransactionType } from "@/lib/mock/client-side";
import { seedClientRows, seedStoreRows } from "./seed";

const { clients, partnerStores, plans, installments, transactions, notifications, supportRequests } = schema;
const CLIENT_ID = demoClient.id;

export class ApiFailure extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

// Seeding ---------------------------------------------------------------------------------------

async function insertSeed(db: Db) {
  const rows = seedClientRows();
  await db.batch([
    db.insert(partnerStores).values(seedStoreRows()).onConflictDoNothing(),
    db.insert(clients).values(rows.client),
    db.insert(plans).values(rows.plans),
    db.insert(installments).values(rows.installments),
    db.insert(transactions).values(rows.transactions),
    db.insert(notifications).values(rows.notifications),
  ]);
}

/**
 * Auto-seeding is OFF unless SEED_DEMO_DATA=true. It used to run on any API call and silently wrote demo
 * rows into whatever database DATABASE_URL points at; it must never fire during a demo or on shared data.
 */
export function autoSeedEnabled(): boolean {
  return process.env.SEED_DEMO_DATA === "true";
}

/** Creates the synthetic demo data the first time the API is used, only when SEED_DEMO_DATA=true. */
export async function ensureSeeded(db: Db) {
  if (!autoSeedEnabled()) return;
  const existing = await db.select({ id: clients.id }).from(clients).where(eq(clients.id, CLIENT_ID));
  if (existing.length === 0) await insertSeed(db);
}

/** Restarts the demo story (late installment, two plans). Deleting the client cascades to its rows. */
export async function resetDemo(db: Db): Promise<ClientState> {
  await db.delete(clients).where(eq(clients.id, CLIENT_ID));
  await insertSeed(db);
  return loadState(db);
}

// Read ------------------------------------------------------------------------------------------

export async function loadState(db: Db): Promise<ClientState> {
  await ensureSeeded(db);
  const [client] = await db.select().from(clients).where(eq(clients.id, CLIENT_ID));
  const [planRows, instRows, txRows, notifRows, reqRows] = await db.batch([
    db
      .select({ plan: plans, merchant: partnerStores.name })
      .from(plans)
      .innerJoin(partnerStores, eq(plans.storeId, partnerStores.id))
      .where(eq(plans.clientId, CLIENT_ID))
      .orderBy(desc(plans.createdOn)),
    db
      .select()
      .from(installments)
      .innerJoin(plans, eq(installments.planId, plans.id))
      .where(eq(plans.clientId, CLIENT_ID))
      .orderBy(asc(installments.idx)),
    db
      .select()
      .from(transactions)
      .where(eq(transactions.clientId, CLIENT_ID))
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
    db
      .select()
      .from(notifications)
      .where(eq(notifications.clientId, CLIENT_ID))
      .orderBy(desc(notifications.createdAt), asc(notifications.id)),
    db.select({ kind: supportRequests.kind }).from(supportRequests).where(eq(supportRequests.clientId, CLIENT_ID)),
  ]);

  const planList: Plan[] = planRows.map(({ plan, merchant }) => ({
    id: plan.id,
    storeId: plan.storeId,
    merchant,
    product: plan.product,
    totalDa: plan.totalDa,
    months: plan.months,
    installments: instRows
      .filter((r) => r.installments.planId === plan.id)
      .map(({ installments: i }) => ({ id: i.id, dueDate: i.dueDate, amountDa: i.amountDa, index: i.idx, paidOn: i.paidOn })),
  }));

  return {
    balanceDa: client.balanceDa,
    frozen: client.frozen,
    plans: planList,
    transactions: txRows.map((t) => ({
      id: t.id,
      date: t.date,
      title: t.title,
      detail: t.detail,
      amountDa: t.amountDa,
      type: t.type as TransactionType,
    })),
    notifications: notifRows.map((n) => ({
      id: n.id,
      group: n.group as ClientNotification["group"],
      kind: n.kind as ClientNotification["kind"],
      icon: n.icon as ClientNotification["icon"],
      title: n.title,
      body: n.body,
      time: n.timeLabel,
      href: n.href,
    })),
    readNotificationIds: notifRows.filter((n) => n.read).map((n) => n.id),
    requests: reqRows.map((r) => r.kind as SupportRequest),
  };
}

export async function listStores(db: Db) {
  await ensureSeeded(db);
  return db.select().from(partnerStores);
}

// Write -----------------------------------------------------------------------------------------

function txRow(title: string, detail: string, amountDa: number, type: TransactionType) {
  return { id: crypto.randomUUID(), clientId: CLIENT_ID, date: todayIso(), title, detail, amountDa, type };
}

/** Pays an installment from the Qist balance. Card payments go through Chargily (lib/server/payments.ts). */
export async function payInstallmentFromBalance(db: Db, installmentId: string): Promise<ClientState> {
  const method = "balance";
  const state = await loadState(db);
  const found = findInstallment(state.plans, installmentId);
  if (!found) throw new ApiFailure(404, "not_found", "Échéance introuvable.");
  const { plan, installment } = found;
  if (installment.paidOn) throw new ApiFailure(409, "already_paid", "Cette échéance est déjà réglée.");
  if (state.balanceDa < installment.amountDa) {
    throw new ApiFailure(409, "insufficient_balance", "Solde insuffisant : rechargez d’abord votre carte.");
  }
  const detail = installment.index === 0 ? "Acompte" : `Échéance ${installment.index} sur ${plan.months}`;
  await db.batch([
    // paid_on IS NULL guard keeps a double submit from paying twice.
    db
      .update(installments)
      .set({ paidOn: todayIso(), method })
      .where(and(eq(installments.id, installmentId), sql`${installments.paidOn} is null`)),
    db
      .update(clients)
      .set({ balanceDa: sql`${clients.balanceDa} - ${installment.amountDa}` })
      .where(and(eq(clients.id, CLIENT_ID), sql`${clients.balanceDa} >= ${installment.amountDa}`)),
    db
      .insert(transactions)
      .values(
        txRow(
          plan.merchant,
          installment.index === 0 ? `Acompte · ${plan.product}` : `${detail} · solde Qist`,
          -installment.amountDa,
          installment.index === 0 ? "purchase" : "installment",
        ),
      ),
  ]);
  return loadState(db);
}

export async function setFrozen(db: Db, frozen: boolean): Promise<ClientState> {
  await ensureSeeded(db);
  await db.update(clients).set({ frozen }).where(eq(clients.id, CLIENT_ID));
  return loadState(db);
}

export async function addRequest(db: Db, kind: SupportRequest): Promise<ClientState> {
  await ensureSeeded(db);
  await db.insert(supportRequests).values({ clientId: CLIENT_ID, kind }).onConflictDoNothing();
  return loadState(db);
}

export async function markNotificationsRead(db: Db, ids: string[]): Promise<ClientState> {
  await ensureSeeded(db);
  if (ids.length) {
    await db
      .update(notifications)
      .set({ read: true })
      .where(and(eq(notifications.clientId, CLIENT_ID), inArray(notifications.id, ids)));
  }
  return loadState(db);
}
