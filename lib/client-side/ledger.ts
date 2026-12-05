// Pure calculations over the demo plans. Every amount on the client screens comes from here,
// so the home card, plans, statistics, profile and late screen always agree.
import { todayIso, type Installment, type Plan } from "@/lib/mock/client-side";

export type OverdueItem = { plan: Plan; installment: Installment; daysLate: number };

const DAY_MS = 86_400_000;

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso) - Date.parse(fromIso)) / DAY_MS);
}

export function unpaid(plan: Plan): Installment[] {
  return plan.installments.filter((i) => !i.paidOn);
}

export function remainingDa(plans: Plan[]): number {
  return plans.flatMap(unpaid).reduce((sum, i) => sum + i.amountDa, 0);
}

export function repaidDa(plans: Plan[]): number {
  return plans.flatMap((p) => p.installments.filter((i) => i.paidOn)).reduce((s, i) => s + i.amountDa, 0);
}

export function totalFinancedDa(plans: Plan[]): number {
  return plans.reduce((s, p) => s + p.totalDa, 0);
}

export function activePlans(plans: Plan[]): Plan[] {
  return plans.filter((p) => unpaid(p).length > 0);
}

/** Unpaid installments whose due date has passed, oldest first. */
export function overdue(plans: Plan[], today = todayIso()): OverdueItem[] {
  return plans
    .flatMap((plan) =>
      unpaid(plan)
        .filter((i) => i.dueDate < today)
        .map((installment) => ({ plan, installment, daysLate: daysBetween(installment.dueDate, today) })),
    )
    .sort((a, b) => a.installment.dueDate.localeCompare(b.installment.dueDate));
}

/** Next unpaid installment that is not late yet. */
export function nextDue(plans: Plan[], today = todayIso()): { plan: Plan; installment: Installment } | null {
  const items = plans
    .flatMap((plan) => unpaid(plan).filter((i) => i.dueDate >= today).map((installment) => ({ plan, installment })))
    .sort((a, b) => a.installment.dueDate.localeCompare(b.installment.dueDate));
  return items[0] ?? null;
}

/** Unpaid amount due before the end of the current month (late ones included). */
export function dueThisMonthDa(plans: Plan[], today = todayIso()): number {
  const monthEnd = `${today.slice(0, 7)}-31`;
  return plans.flatMap(unpaid).filter((i) => i.dueDate <= monthEnd).reduce((s, i) => s + i.amountDa, 0);
}

/** Installments already due (paid or not): how many were paid on or before their due date. */
export function paymentHabits(plans: Plan[], today = todayIso()) {
  const due = plans.flatMap((p) => p.installments).filter((i) => i.dueDate <= today);
  const late = due.filter((i) => (i.paidOn ? i.paidOn > i.dueDate : i.dueDate < today));
  const delays = late.map((i) => daysBetween(i.dueDate, i.paidOn ?? today));
  const onTimeRate = due.length ? Math.round(((due.length - late.length) / due.length) * 100) : 100;
  const averageDelayDays = delays.length ? Math.round(delays.reduce((a, b) => a + b, 0) / delays.length) : 0;
  return { onTimeRate, lateCount: late.length, averageDelayDays };
}

export function installmentCounts(plans: Plan[]) {
  const all = plans.flatMap((p) => p.installments);
  return { paid: all.filter((i) => i.paidOn).length, total: all.length };
}

/** Purchase cap still available: the client's level cap minus what is still owed. */
export function availableCapDa(plans: Plan[], levelCapDa: number): number {
  return Math.max(0, levelCapDa - remainingDa(plans));
}

export function findInstallment(plans: Plan[], installmentId: string): OverdueItem | null {
  for (const plan of plans) {
    const installment = plan.installments.find((i) => i.id === installmentId);
    if (installment) return { plan, installment, daysLate: Math.max(0, daysBetween(installment.dueDate, todayIso())) };
  }
  return null;
}

// Dates ------------------------------------------------------------------------------------------

const LONG = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const SHORT = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const DAY_MONTH = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

/** "2027-01-04" -> "4 janvier 2027" */
export const formatLongDate = (iso: string) => LONG.format(Date.parse(iso));
/** "2027-01-04" -> "4 janv." */
export const formatShortDate = (iso: string) => SHORT.format(Date.parse(iso));
/** "2026-11-30" -> "30 novembre" */
export const formatDayMonth = (iso: string) => DAY_MONTH.format(Date.parse(iso));
/** "2026-12-04" -> "Décembre 2026" */
export const formatMonth = (iso: string) => {
  const s = MONTH.format(Date.parse(iso));
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// Rules -----------------------------------------------------------------------------------------

export type OfferBlock = "late_installment" | "card_frozen" | "cap_exceeded";

/** Why a new plan cannot be opened (checked in the browser for the UI and again on the server). */
export function offerBlock(plans: Plan[], frozen: boolean, totalDa: number, levelCapDa: number): OfferBlock | null {
  if (overdue(plans).length > 0) return "late_installment";
  if (frozen) return "card_frozen";
  const financedDa = totalDa - Math.round(totalDa * 0.25);
  if (financedDa > availableCapDa(plans, levelCapDa)) return "cap_exceeded";
  return null;
}
