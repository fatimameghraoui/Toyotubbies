// CEO console: read-only analytics over the real Neon data + two human actions (reminder, support
// request handling). The prototype has a handful of rows, so figures are computed in TypeScript from
// one batch of reads; at scale these become SQL aggregates / a nightly rollup.
import { desc, eq } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { schema } from "@/lib/db";
import {
  DAILY_WINDOW,
  type AdminOverview,
  type DailyPoint,
  type LateRow,
  type RequestRow,
  type StoreRow,
} from "@/lib/admin/types";
import { formatDa } from "@/lib/client-side/format";
import { daysBetween, formatLongDate } from "@/lib/client-side/ledger";
import { todayIso } from "@/lib/mock/client-side";
import { ApiFailure, ensureSeeded } from "./client-repo";
import { getStore } from "./sales-repo";

const { clients, partnerStores, plans, installments, sales, payments, supportRequests, notifications } = schema;

function isoMinusDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

const reminderId = (installmentId: string, today: string) => `rem-${installmentId}-${today}`;

export async function getOverview(db: Db): Promise<AdminOverview> {
  await ensureSeeded(db);
  await getStore(db); // seeds the cashier catalogue on a fresh database when SEED_DEMO_DATA=true
  const today = todayIso();

  const [clientRows, storeRows, planRows, instRows, saleRows, paymentRows, requestRows, reminderRows] = await db.batch([
    db.select({ id: clients.id, firstName: clients.firstName, lastName: clients.lastName }).from(clients),
    db.select().from(partnerStores),
    db.select().from(plans),
    db.select().from(installments),
    db.select({ storeId: sales.storeId, openedAt: sales.openedAt, acceptedAt: sales.acceptedAt, planId: sales.planId }).from(sales),
    db.select().from(payments).orderBy(desc(payments.createdAt)).limit(10),
    db.select().from(supportRequests).orderBy(desc(supportRequests.createdAt)),
    db.select({ id: notifications.id }).from(notifications),
  ]);

  const clientName = new Map(clientRows.map((c) => [c.id, `${c.firstName} ${c.lastName}`]));
  const storeById = new Map(storeRows.map((s) => [s.id, s]));
  const reminders = new Set(reminderRows.map((r) => r.id));
  const instByPlan = new Map<string, typeof instRows>();
  for (const i of instRows) instByPlan.set(i.planId, [...(instByPlan.get(i.planId) ?? []), i]);

  // A sale is validated once its down payment (installment 0) is paid.
  const downPaidOn = new Map<string, string>();
  for (const i of instRows) if (i.idx === 0 && i.paidOn) downPaidOn.set(i.planId, i.paidOn);
  const validated = planRows.filter((p) => downPaidOn.has(p.id));
  const validatedIds = new Set(validated.map((p) => p.id));

  let outstandingDa = 0;
  let lateDa = 0;
  let collectedDa = 0;
  let paidMonthlyDa = 0;
  const late: LateRow[] = [];
  const lateByStore = new Map<string, number>();
  for (const i of instRows) {
    if (i.paidOn) collectedDa += i.amountDa;
    if (i.idx === 0 || !validatedIds.has(i.planId)) continue;
    const plan = planRows.find((p) => p.id === i.planId)!;
    if (i.paidOn) {
      paidMonthlyDa += i.amountDa;
      continue;
    }
    outstandingDa += i.amountDa;
    if (i.dueDate < today) {
      lateDa += i.amountDa;
      lateByStore.set(plan.storeId, (lateByStore.get(plan.storeId) ?? 0) + i.amountDa);
      late.push({
        installmentId: i.id,
        planId: plan.id,
        clientName: clientName.get(plan.clientId) ?? plan.clientId,
        storeName: storeById.get(plan.storeId)?.name ?? plan.storeId,
        product: plan.product,
        amountDa: i.amountDa,
        dueDate: i.dueDate,
        daysLate: daysBetween(i.dueDate, today),
        remindedToday: reminders.has(reminderId(i.id, today)),
      });
    }
  }
  late.sort((a, b) => b.daysLate - a.daysLate);

  const volumeDa = validated.reduce((sum, p) => sum + p.totalDa, 0);

  const daily: DailyPoint[] = Array.from({ length: DAILY_WINDOW }, (_, k) => {
    const date = isoMinusDays(today, DAILY_WINDOW - 1 - k);
    return {
      date,
      volumeDa: validated.filter((p) => downPaidOn.get(p.id) === date).reduce((s, p) => s + p.totalDa, 0),
      collectedDa: instRows.filter((i) => i.paidOn === date).reduce((s, i) => s + i.amountDa, 0),
    };
  });

  const salePaid = (s: (typeof saleRows)[number]) => s.planId !== null && validatedIds.has(s.planId);
  const funnel: AdminOverview["funnel"] = [
    { key: "created", count: saleRows.length },
    { key: "opened", count: saleRows.filter((s) => s.openedAt !== null).length },
    { key: "accepted", count: saleRows.filter((s) => s.acceptedAt !== null).length },
    { key: "paid", count: saleRows.filter(salePaid).length },
  ];

  const stores: StoreRow[] = storeRows
    .map((s) => {
      const storePlans = validated.filter((p) => p.storeId === s.id);
      return {
        id: s.id,
        name: s.name,
        commune: s.commune,
        category: s.category,
        qrCreated: saleRows.filter((x) => x.storeId === s.id).length,
        validatedSales: storePlans.length,
        volumeDa: storePlans.reduce((sum, p) => sum + p.totalDa, 0),
        lateDa: lateByStore.get(s.id) ?? 0,
      };
    })
    .sort((a, b) => b.volumeDa - a.volumeDa || b.qrCreated - a.qrCreated || a.name.localeCompare(b.name, "fr"));

  const requests: RequestRow[] = requestRows.map((r) => ({
    id: r.id,
    clientName: clientName.get(r.clientId) ?? r.clientId,
    kind: r.kind as RequestRow["kind"],
    status: r.status === "traitée" ? "traitée" : "ouverte",
    createdAt: r.createdAt.toISOString(),
  }));

  return {
    today,
    generatedAt: new Date().toISOString(),
    kpis: {
      validatedSales: validated.length,
      volumeDa,
      avgBasketDa: validated.length ? Math.round(volumeDa / validated.length) : 0,
      awaitingDownPayment: planRows.length - validated.length,
      outstandingDa,
      lateDa,
      lateCount: late.length,
      lateRatePct: outstandingDa ? Math.round((lateDa / outstandingDa) * 1000) / 10 : 0,
      collectedDa,
      clients: clientRows.length,
      partnerStores: storeRows.length,
      activeStores: new Set(validated.map((p) => p.storeId)).size,
    },
    daily,
    funnel,
    repayment: { paidDa: paidMonthlyDa, upcomingDa: outstandingDa - lateDa, lateDa },
    stores,
    late,
    requests,
    payments: paymentRows.map((p) => ({
      id: p.id,
      clientName: clientName.get(p.clientId) ?? p.clientId,
      kind: p.kind as "installment" | "topup",
      method: p.method,
      amountDa: p.amountDa,
      status: p.status as "pending" | "paid" | "failed" | "canceled",
      livemode: p.livemode,
      createdAt: p.createdAt.toISOString(),
    })),
  };
}

/** A Qist team member sends an in-app reminder for a late installment (max one per installment per day). */
export async function sendReminder(db: Db, installmentId: unknown): Promise<{ sent: true }> {
  if (typeof installmentId !== "string" || !installmentId) throw new ApiFailure(400, "invalid_body", "installmentId requis.");
  const [row] = await db
    .select({ inst: installments, plan: plans, storeName: partnerStores.name })
    .from(installments)
    .innerJoin(plans, eq(installments.planId, plans.id))
    .innerJoin(partnerStores, eq(plans.storeId, partnerStores.id))
    .where(eq(installments.id, installmentId));
  if (!row) throw new ApiFailure(404, "not_found", "Échéance introuvable.");
  const today = todayIso();
  if (row.inst.paidOn) throw new ApiFailure(409, "already_paid", "Cette échéance est déjà réglée.");
  if (row.inst.dueDate >= today) throw new ApiFailure(409, "not_late", "Cette échéance n’est pas en retard.");

  const inserted = await db
    .insert(notifications)
    .values({
      id: reminderId(installmentId, today),
      clientId: row.plan.clientId,
      group: "today",
      kind: "payment",
      icon: "clock",
      title: "Rappel : échéance en retard",
      body: `${formatDa(row.inst.amountDa)} dus depuis le ${formatLongDate(row.inst.dueDate)} · ${row.storeName}. Réglez-la pour pouvoir acheter à nouveau.`,
      timeLabel: formatLongDate(today),
      href: `/client-side/payer?echeance=${encodeURIComponent(installmentId)}`,
    })
    .onConflictDoNothing()
    .returning({ id: notifications.id });
  if (!inserted.length) throw new ApiFailure(409, "already_reminded", "Un rappel a déjà été envoyé aujourd’hui.");
  return { sent: true };
}

export async function setRequestStatus(db: Db, id: number, status: unknown): Promise<{ id: number; status: string }> {
  if (status !== "ouverte" && status !== "traitée") throw new ApiFailure(400, "invalid_status", "Statut : « ouverte » ou « traitée ».");
  if (!Number.isInteger(id)) throw new ApiFailure(400, "invalid_id", "Identifiant invalide.");
  const rows = await db
    .update(supportRequests)
    .set({ status })
    .where(eq(supportRequests.id, id))
    .returning({ id: supportRequests.id, status: supportRequests.status });
  if (!rows.length) throw new ApiFailure(404, "not_found", "Demande introuvable.");
  return rows[0];
}
