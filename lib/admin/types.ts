// Shapes of the CEO console (/admin, app/api/admin/*). See docs/contracts.md.

export type AdminKpis = {
  /** Sales whose 25 % down payment is paid (the merchant can hand over the item). */
  validatedSales: number;
  /** Sum of the product prices of validated sales. */
  volumeDa: number;
  avgBasketDa: number;
  /** Plans accepted by the client but whose down payment is not paid yet. */
  awaitingDownPayment: number;
  /** What Qist still has to collect on validated plans (unpaid monthly installments). */
  outstandingDa: number;
  /** Unpaid installments whose due date has passed. */
  lateDa: number;
  lateCount: number;
  /** Share of the outstanding amount that is overdue (lateDa / outstandingDa), in %. */
  lateRatePct: number;
  /** Everything clients paid on installments (down payments included). */
  collectedDa: number;
  clients: number;
  partnerStores: number;
  /** Partner stores with at least one validated sale. */
  activeStores: number;
};

export type DailyPoint = { date: string; volumeDa: number; collectedDa: number };

export type FunnelStep = { key: "created" | "opened" | "accepted" | "paid"; count: number };

/** Monthly installments of validated plans, by state (amounts in DA). */
export type Repayment = { paidDa: number; upcomingDa: number; lateDa: number };

export type StoreRow = {
  id: string;
  name: string;
  commune: string;
  category: string;
  qrCreated: number;
  validatedSales: number;
  volumeDa: number;
  lateDa: number;
};

export type LateRow = {
  installmentId: string;
  planId: string;
  clientName: string;
  storeName: string;
  product: string;
  amountDa: number;
  dueDate: string;
  daysLate: number;
  remindedToday: boolean;
};

export type RequestRow = {
  id: number;
  clientName: string;
  kind: "review" | "contest" | "deletion";
  status: "ouverte" | "traitée";
  createdAt: string;
};

export type PaymentRow = {
  id: string;
  clientName: string;
  kind: "installment" | "topup";
  method: string;
  amountDa: number;
  status: "pending" | "paid" | "failed" | "canceled";
  livemode: boolean;
  createdAt: string;
};

export type AdminOverview = {
  today: string;
  generatedAt: string;
  kpis: AdminKpis;
  daily: DailyPoint[];
  funnel: FunnelStep[];
  repayment: Repayment;
  stores: StoreRow[];
  late: LateRow[];
  requests: RequestRow[];
  payments: PaymentRow[];
};

/** Days shown on the daily charts. */
export const DAILY_WINDOW = 14;
