// SYNTHETIC DEMO DATA — not a real person, card, plan or merchant.
// One consistent story so every screen agrees: today is 4 Dec 2026, Amina has two plans and one
// installment that is 4 days late. Every amount shown in the app is derived from this file
// (see lib/client-side/ledger.ts) plus what the user does during the demo (demo-store).


/** Fixed "today" for the demo, so dates and the "J+4" delay never drift. */
/** Today's date in Algeria (Africa/Algiers), as "YYYY-MM-DD". Used for due dates and lateness. */
export function todayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Algiers" }).format(now);
}

export const demoClient = {
  firstName: "Amina",
  lastName: "Benali",
  phoneDigits: "555000021",
  wilaya: "Alger",
  incomeDa: 40_000,
  ongoingMonthlyDa: 4_000,
  /** Single demo client (no custom auth). */
  id: "demo-amina",
  /** Level 1 ("Départ") purchase cap, spec V0.3. */
  levelCapDa: 20_000,
} as const;

// SYNTHETIC virtual card. The number uses the ISO 7812 "9" prefix (no card network) and fails the Luhn
// check, so it can never be a real card. In production these details come from the card issuer's API at
// display time and are never stored by Qist (PCI DSS).
export const demoCardIdentity = {
  number: "9821 4410 7730 4821",
  last4: "4821",
  holder: "AMINA BENALI",
  expiry: "12 / 29",
  cvv: "731",
} as const;

export type CardIdentity = { number: string; last4: string; holder: string; expiry: string; cvv: string };

/** SYNTHETIC card for any client: same rules as the demo card (prefix 9, fails Luhn), digits derived
 * from the client id so each account shows its own stable number. */
export function cardIdentityFor(client: { id: string; firstName: string; lastName: string; isDemo: boolean }): CardIdentity {
  if (client.isDemo) return demoCardIdentity;
  let h = 2166136261;
  const digits: number[] = [9, 8];
  for (let i = 0; digits.length < 16; i++) {
    h = Math.imul(h ^ client.id.charCodeAt(i % client.id.length), 16777619) >>> 0;
    digits.push(h % 10);
  }
  // Force a failing Luhn checksum so the number can never be a valid card.
  const luhn = (d: number[]) =>
    d.reduceRight((sum, n, i) => {
      const k = (d.length - 1 - i) % 2 === 1 ? n * 2 : n;
      return sum + (k > 9 ? k - 9 : k);
    }, 0) % 10;
  if (luhn(digits) === 0) digits[15] = (digits[15] + 1) % 10;
  const number = digits.join("").replace(/(d{4})(?=d)/g, "$1 ");
  return {
    number,
    last4: digits.slice(12).join(""),
    holder: `${client.firstName} ${client.lastName}`.trim().toUpperCase(),
    expiry: "12 / 29",
    cvv: String(100 + (h % 900)),
  };
}

export type Installment = {
  id: string;
  /** ISO date (yyyy-mm-dd). */
  dueDate: string;
  amountDa: number;
  /** 0 = down payment (acompte), then 1..n. */
  index: number;
  paidOn: string | null;
};

export type Plan = {
  id: string;
  storeId: string;
  merchant: string;
  product: string;
  totalDa: number;
  months: number;
  installments: Installment[];
};

export type TransactionType = "purchase" | "installment" | "topup" | "refund";
export type Transaction = {
  id: string;
  date: string;
  title: string;
  detail: string;
  amountDa: number;
  type: TransactionType;
};

export type NotificationKind = "payment" | "plan" | "offer";
export type NotificationIcon = "clock" | "bag" | "check" | "card";
export type ClientNotification = {
  id: string;
  group: "today" | "week";
  kind: NotificationKind;
  icon: NotificationIcon;
  title: string;
  body: string;
  time: string;
  /** Where tapping the notification leads. */
  href: string;
};

/** 25 % down payment, then equal monthly installments on the same day of the month. */
export function buildPlan(p: {
  id: string;
  storeId: string;
  merchant: string;
  product: string;
  totalDa: number;
  months: number;
  startDate: string;
}): Plan {
  const down = Math.round(p.totalDa * 0.25);
  const monthly = Math.round((p.totalDa - down) / p.months);
  const [y, m, d] = p.startDate.split("-").map(Number);
  const installments: Installment[] = Array.from({ length: p.months + 1 }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1 + i, d));
    return {
      id: `${p.id}-${i}`,
      dueDate: date.toISOString().slice(0, 10),
      amountDa: i === 0 ? down : monthly,
      index: i,
      paidOn: null,
    };
  });
  return { id: p.id, storeId: p.storeId, merchant: p.merchant, product: p.product, totalDa: p.totalDa, months: p.months, installments };
}

function withPaid(plan: Plan, paid: Record<number, string>): Plan {
  return {
    ...plan,
    installments: plan.installments.map((i) => ({ ...i, paidOn: paid[i.index] ?? null })),
  };
}

/** Plans Amina already has when the demo starts. */
export const seedPlans: Plan[] = [
  withPaid(
    buildPlan({ id: "QI-3907", storeId: "st-electro-center", merchant: "Électro Center", product: "Réfrigérateur", totalDa: 6_600, months: 3, startDate: "2026-11-04" }),
    { 0: "2026-11-04", 1: "2026-12-04" },
  ),
  // Installment 1 (30 Nov 2026) is unpaid, so it is late from 1 Dec 2026 on.
  withPaid(
    buildPlan({ id: "QI-3615", storeId: "st-studio-meuble", merchant: "Studio Meuble", product: "Canapé", totalDa: 8_000, months: 3, startDate: "2026-10-30" }),
    { 0: "2026-10-30" },
  ),
];

/** The offer behind the QR code shown at the Boutique Nour checkout. */

export const seedBalanceDa = 850;

export const seedTransactions: Transaction[] = [
  { id: "t4", date: "2026-12-04", title: "Électro Center", detail: "Échéance 1 sur 3", amountDa: -1_650, type: "installment" },
  { id: "t3", date: "2026-12-01", title: "Recharge Chargily", detail: "Créditée", amountDa: 2_000, type: "topup" },
  { id: "t2", date: "2026-11-04", title: "Électro Center", detail: "Acompte · Réfrigérateur", amountDa: -1_650, type: "purchase" },
  { id: "t1", date: "2026-10-30", title: "Studio Meuble", detail: "Acompte · Canapé", amountDa: -2_000, type: "purchase" },
];

export const seedNotifications: ClientNotification[] = [
  { id: "n1", group: "today", kind: "payment", icon: "clock", title: "Échéance en retard", body: "2 000 DA dus depuis le 30 novembre · Studio Meuble.", time: "Il y a 2 h", href: "/client-side/payer?echeance=QI-3615-1" },
  { id: "n2", group: "today", kind: "plan", icon: "bag", title: "Votre prochaine échéance", body: "1 650 DA le 4 janvier · Électro Center.", time: "Il y a 5 h", href: "/client-side/plans" },
  { id: "n3", group: "week", kind: "payment", icon: "check", title: "Paiement confirmé", body: "Votre échéance de 1 650 DA a été réglée.", time: "Aujourd’hui", href: "/client-side/statistiques" },
  { id: "n4", group: "week", kind: "payment", icon: "card", title: "Recharge confirmée", body: "2 000 DA ont été ajoutés à votre carte.", time: "Mardi", href: "/client-side/statistiques" },
];
