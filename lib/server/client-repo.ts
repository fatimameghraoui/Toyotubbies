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
import { clearCurrentClient, currentClientId, isDemoClient, setCurrentClient } from "./session";

const { clients, partnerStores, plans, installments, transactions, notifications, supportRequests } = schema;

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
  const existing = await db.select({ id: clients.id }).from(clients).where(eq(clients.id, demoClient.id));
  if (existing.length === 0) await insertSeed(db);
}

/** "Découvrir la démo": restarts the demo story (late installment, two plans) and switches the browser
 * to the demo client. Deleting the client cascades to its rows. */
export async function resetDemo(db: Db): Promise<ClientState> {
  await db.delete(clients).where(eq(clients.id, demoClient.id));
  await insertSeed(db);
  await setCurrentClient(demoClient.id);
  return loadState(db, demoClient.id);
}

// Read ------------------------------------------------------------------------------------------

export async function loadState(db: Db, id?: string): Promise<ClientState> {
  await ensureSeeded(db);
  const CLIENT_ID = id ?? (await currentClientId());
  const [client] = await db.select().from(clients).where(eq(clients.id, CLIENT_ID));
  if (!client) {
    throw new ApiFailure(404, "account_not_found", "Compte introuvable : reconnectez-vous ou ouvrez la démo.");
  }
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
    profile: {
      id: client.id,
      firstName: client.firstName,
      lastName: client.lastName,
      phoneDigits: client.phoneDigits,
      wilaya: client.wilaya,
      levelCapDa: client.levelCapDa,
      isDemo: isDemoClient(client.id),
    },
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

function txRow(clientId: string, title: string, detail: string, amountDa: number, type: TransactionType) {
  return { id: crypto.randomUUID(), clientId, date: todayIso(), title, detail, amountDa, type };
}

/** Pays an installment from the Qist balance. Card payments go through Chargily (lib/server/payments.ts). */
export async function payInstallmentFromBalance(db: Db, installmentId: string): Promise<ClientState> {
  const method = "balance";
  const CLIENT_ID = await currentClientId();
  const state = await loadState(db, CLIENT_ID);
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
          CLIENT_ID,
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
  await db.update(clients).set({ frozen }).where(eq(clients.id, await currentClientId()));
  return loadState(db);
}

export async function addRequest(db: Db, kind: SupportRequest): Promise<ClientState> {
  await ensureSeeded(db);
  await db.insert(supportRequests).values({ clientId: await currentClientId(), kind }).onConflictDoNothing();
  return loadState(db);
}

export async function markNotificationsRead(db: Db, ids: string[]): Promise<ClientState> {
  await ensureSeeded(db);
  if (ids.length) {
    await db
      .update(notifications)
      .set({ read: true })
      .where(and(eq(notifications.clientId, await currentClientId()), inArray(notifications.id, ids)));
  }
  return loadState(db);
}

// Accounts --------------------------------------------------------------------------------------
// No custom auth (hackathon rule): the phone number picks the account and the browser keeps its id in
// a cookie (lib/server/session.ts). Only name, phone and wilaya are stored: no ID number, selfie,
// address or income (data minimisation, Law 18-07). Location stays empty: we never guess where a
// client lives, so new accounts do not distort the expansion engine.

const LEVEL1_CAP_DA = demoClient.levelCapDa;
const NAME_RE = /^[\p{L}][\p{L}' -]{0,39}$/u;

function cleanName(value: unknown, field: string): string {
  const v = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (!NAME_RE.test(v)) throw new ApiFailure(400, "invalid_name", `${field} invalide.`);
  return v;
}

function cleanPhone(value: unknown): string {
  const v = typeof value === "string" ? value.replace(/\D/g, "").replace(/^0/, "") : "";
  if (!/^[567]\d{8}$/.test(v)) throw new ApiFailure(400, "invalid_phone", "Numéro de mobile invalide.");
  return v;
}

/** Sign-up: a new, empty account (0 DA, no plan, level 1 cap) that this browser then uses. */
export async function createAccount(db: Db, input: Record<string, unknown>): Promise<ClientState> {
  const firstName = cleanName(input.firstName, "Prénom");
  const lastName = cleanName(input.lastName, "Nom");
  const phoneDigits = cleanPhone(input.phoneDigits);
  const wilaya = typeof input.wilaya === "string" && input.wilaya.trim() ? input.wilaya.trim().slice(0, 40) : "";
  if (!wilaya) throw new ApiFailure(400, "invalid_wilaya", "Wilaya manquante.");
  const [taken] = await db.select({ id: clients.id }).from(clients).where(eq(clients.phoneDigits, phoneDigits));
  if (taken) throw new ApiFailure(409, "phone_taken", "Ce numéro a déjà un compte : utilisez « J’ai déjà un compte ».");

  const id = `cli-${crypto.randomUUID()}`;
  await db.insert(clients).values({ id, firstName, lastName, phoneDigits, wilaya, levelCapDa: LEVEL1_CAP_DA, lat: null, lng: null });
  await setCurrentClient(id);
  return loadState(db, id);
}

/** "J’ai déjà un compte": opens the account of this phone number (demo: no SMS code). */
export async function openAccount(db: Db, input: Record<string, unknown>): Promise<ClientState> {
  const phoneDigits = cleanPhone(input.phoneDigits);
  const [found] = await db.select({ id: clients.id }).from(clients).where(eq(clients.phoneDigits, phoneDigits));
  if (!found) throw new ApiFailure(404, "no_account", "Aucun compte pour ce numéro : créez-en un.");
  await setCurrentClient(found.id);
  return loadState(db, found.id);
}

/** Deletes the browser's own account and all its rows (cascade). The demo client is only reset. */
export async function deleteOwnAccount(db: Db): Promise<{ deleted: true }> {
  const id = await currentClientId();
  if (isDemoClient(id)) throw new ApiFailure(409, "demo_account", "Le compte de démo ne se supprime pas : utilisez « Découvrir la démo » pour le réinitialiser.");
  await db.delete(clients).where(eq(clients.id, id));
  await clearCurrentClient();
  return { deleted: true };
}
