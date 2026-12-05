// Business assumptions shared by the app (/admin) and the scripts (scripts/score-grid.ts).
// Change them here only. ALL ARE HYPOTHESES TO VALIDATE with real merchants before quoting any DA figure.
// No imports: scripts run this file directly with Node's type stripping.

/** Merchant commission Qist takes on each financed sale (8 %). */
export const COMMISSION_RATE = 0.08;

/** Expected length of a merchant partnership, used to amortise the one-off acquisition cost. */
export const PARTNERSHIP_MONTHS = 12;

/** One-off cost of signing a merchant with a field visit (transport, agent time, onboarding), in DA. */
export const VISIT_COST_DA = 8000;

/** Financed purchases per client per month in a category the client can reach. */
export const PLANS_PER_CLIENT_MONTH = 0.5;
