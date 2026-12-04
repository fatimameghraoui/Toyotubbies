// Shapes shared by the cashier API (app/api/caisse/*), the client offer API and the screens.
// See docs/contracts.md.

/** The cashier works for one partner store (no custom auth in the prototype). */
export const CAISSE_STORE_ID = "st-boutique-nour";

/** A sale QR is valid for 30 minutes. */
export const SALE_TTL_MINUTES = 30;
export const PRICE_MIN_DA = 1_000;
export const PLAN_MONTHS = [3, 4, 5] as const;
export type PlanMonths = (typeof PLAN_MONTHS)[number];

export type Product = {
  id: string;
  name: string;
  category: string;
  priceDa: number;
  stock: number;
  active: boolean;
};

export type StoreInfo = { id: string; name: string; commune: string; maxBasketDa: number };

export type SaleStatus = "pending" | "opened" | "accepted" | "paid" | "canceled" | "expired";

export type SaleView = {
  id: string;
  productId: string | null;
  productName: string;
  priceDa: number;
  downPaymentDa: number;
  status: SaleStatus;
  months: number | null;
  planId: string | null;
  createdAt: string;
  expiresAt: string;
};

export type OfferOption = { months: PlanMonths; monthlyDa: number };

/** What the client sees after scanning a sale QR. */
export type OfferView = {
  id: string;
  storeName: string;
  storeCommune: string;
  productName: string;
  priceDa: number;
  downPaymentDa: number;
  options: OfferOption[];
  status: SaleStatus;
  planId: string | null;
  availableCapDa: number;
  block: "late_installment" | "card_frozen" | "cap_exceeded" | null;
};

export function downPaymentDa(totalDa: number): number {
  return Math.round(totalDa * 0.25);
}

export function monthlyDa(totalDa: number, months: number): number {
  return Math.round((totalDa - downPaymentDa(totalDa)) / months);
}

/** "QV-7K2P9X" — no 0/O/1/I so it can be read aloud or typed without mistakes. */
export function newSaleCode(): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `QV-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("")}`;
}

/** Accepts "QV-7K2P9X", "qv7k2p9x", or a full offer URL (…/client-side/offre/QV-7K2P9X). */
export function parseSaleCode(input: string): string | null {
  const raw = input.trim().toUpperCase();
  const m = raw.match(/QV-?([2-9A-HJ-NP-Z]{6})\b/);
  return m ? `QV-${m[1]}` : null;
}
