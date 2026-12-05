// Shape shared by the API (app/api/client/*) and the client store. See docs/contracts.md.
import type { ClientNotification, Plan, Transaction } from "@/lib/mock/client-side";

export type PaymentMethod = "balance" | "EDAHABIA" | "CIB";
export type SupportRequest = "review" | "contest" | "deletion";

export const SUPPORT_REQUESTS: SupportRequest[] = ["review", "contest", "deletion"];
export const PAYMENT_METHODS: PaymentMethod[] = ["balance", "EDAHABIA", "CIB"];

/** The client using this browser (from the database). */
export type ClientProfile = {
  id: string;
  firstName: string;
  lastName: string;
  phoneDigits: string;
  wilaya: string;
  levelCapDa: number;
  /** The synthetic demo client (Amina), opened by "Découvrir la démo". */
  isDemo: boolean;
};

export type ClientState = {
  profile: ClientProfile;
  balanceDa: number;
  frozen: boolean;
  plans: Plan[];
  transactions: Transaction[];
  /** From the database (seeded story + reminders sent by the Qist team from /admin). */
  notifications: ClientNotification[];
  readNotificationIds: string[];
  requests: SupportRequest[];
};

export type ApiError = { error: string; message: string };

/** Top-up bounds (DA) — also checked server-side. */
export const TOP_UP_MIN_DA = 500;
export const TOP_UP_MAX_DA = 100_000;
