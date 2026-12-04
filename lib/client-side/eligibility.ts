// Eligibility rule from the Qist spec V0.3 §6.3–6.4 (simple rules, no AI).
// Monthly installments (existing + new) must stay ≤ 30 % of net monthly income.
// Level 1 ("Départ") cap is 20 000 DA with a 25 % down payment.

export const DEBT_RATIO = 0.3;
export const LEVEL_1_CAP_DA = 20_000;
export const DOWN_PAYMENT_RATE = 0.25;
/** Shortest standard plan: down payment + 3 installments. */
export const MIN_INSTALLMENTS = 3;

export type IncomeBracket = "lt30" | "30to60" | "60to100" | "100to150" | "gt150";

/** Representative monthly income used for the demo rule (the 30–60k bracket uses the Figma demo value). */
export const BRACKET_INCOME_DA: Record<IncomeBracket, number> = {
  lt30: 25_000,
  "30to60": 40_000,
  "60to100": 80_000,
  "100to150": 125_000,
  gt150: 150_000,
};

export type EligibilityResult =
  | { eligible: true; capDa: number; monthlyRoomDa: number }
  | { eligible: false; reason: "income"; monthlyRoomDa: number };

export function checkEligibility(incomeDa: number, ongoingMonthlyDa: number): EligibilityResult {
  const monthlyRoomDa = Math.max(0, incomeDa * DEBT_RATIO - ongoingMonthlyDa);
  // The smallest installment at the level-1 cap must fit in the remaining room.
  const smallestInstallment = (LEVEL_1_CAP_DA * (1 - DOWN_PAYMENT_RATE)) / MIN_INSTALLMENTS;
  if (monthlyRoomDa < smallestInstallment) {
    return { eligible: false, reason: "income", monthlyRoomDa };
  }
  return { eligible: true, capDa: LEVEL_1_CAP_DA, monthlyRoomDa };
}
