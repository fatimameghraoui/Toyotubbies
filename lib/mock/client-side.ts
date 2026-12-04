// SYNTHETIC DEMO DATA — not a real person, card, plan or merchant.
// Values mirror the Figma "client side" frames.

export const DEMO_OTP = "123456";

export const demoClient = {
  firstName: "Amina",
  lastName: "Benali",
  phoneDigits: "555000021",
  wilaya: "Alger",
  incomeDa: 40_000,
  ongoingMonthlyDa: 4_000,
  levelCapDa: 20_000,
  levelUsedDa: 8_000,
} as const;

export const demoCard = {
  last4: "4821",
  holder: "AMINA BENALI",
  expiry: "12 / 29",
  balanceDa: 12_400,
  availableDa: 41_800,
  dueThisMonthDa: 4_950,
  installmentsPaid: 2,
  installmentsTotal: 5,
  nextDueDate: "4 janv.",
  nextDueDa: 1_650,
  onTimeRate: "94 %",
  activePlans: 3,
  remainingDa: 18_200,
} as const;

export type ScheduleItem = {
  id: string;
  date: string;
  label: string;
  amountDa: number;
  status: "paid" | "upcoming";
};

export const demoPlan = {
  id: "QI-4821",
  months: 3,
  totalDa: 8_000,
  schedule: [
    { id: "s0", date: "4 décembre 2026", label: "Acompte confirmé", amountDa: 2_000, status: "paid" },
    { id: "s1", date: "4 janvier 2027", label: "Mensualité 1 sur 3", amountDa: 2_000, status: "upcoming" },
    { id: "s2", date: "4 février 2027", label: "Mensualité 2 sur 3", amountDa: 2_000, status: "upcoming" },
    { id: "s3", date: "4 mars 2027", label: "Mensualité 3 sur 3", amountDa: 2_000, status: "upcoming" },
  ] satisfies ScheduleItem[],
};

export const demoLate = {
  dueLabel: "Échéance du 4 janvier · J+4",
  amountDa: 2_000,
  product: "Veste en denim · Plan QI-4821",
} as const;

export type TransactionType = "purchase" | "installment" | "topup" | "refund";

export type Transaction = {
  id: string;
  title: string;
  subtitle: string;
  amountLabel: string;
  type: TransactionType;
};

export const demoStats = {
  remainingDa: 18_200,
  totalDa: 36_400,
  repaidDa: 18_200,
  onTimeRate: "94 %",
  lateCount: "1",
  averageDelay: "2 jours",
  month: "Décembre 2026",
  transactions: [
    { id: "t1", title: "Électro Center", subtitle: "4 déc. · Achat", amountLabel: "−6 600 DA", type: "purchase" },
    { id: "t2", title: "Échéance · Studio", subtitle: "4 déc. · Payée", amountLabel: "−1 650 DA", type: "installment" },
    { id: "t3", title: "Recharge Chargily", subtitle: "3 déc. · Créditée", amountLabel: "+4 950 DA", type: "topup" },
  ] satisfies Transaction[],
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
  unread: boolean;
};

export const demoNotifications: ClientNotification[] = [
  { id: "n1", group: "today", kind: "payment", icon: "clock", title: "Votre échéance approche", body: "1 650 DA seront prélevés le 4 janvier.", time: "Il y a 2 h", unread: true },
  { id: "n2", group: "today", kind: "plan", icon: "bag", title: "Commande en préparation", body: "Électro Center prépare votre commande TQ-10482.", time: "Il y a 5 h", unread: true },
  { id: "n3", group: "week", kind: "payment", icon: "check", title: "Paiement confirmé", body: "Votre échéance de 1 650 DA a été réglée.", time: "Vendredi", unread: false },
  { id: "n4", group: "week", kind: "payment", icon: "card", title: "Recharge confirmée", body: "4 950 DA ont été ajoutés à votre carte.", time: "Jeudi", unread: false },
];
