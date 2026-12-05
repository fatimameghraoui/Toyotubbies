// Shapes of GET /api/admin/expansion (see docs/contracts.md and docs/admin-expansion-engine.md §10).
import type { StoreCategory } from "@/lib/mock/stores";

export const EXPANSION_CATEGORIES: StoreCategory[] = ["electromenager", "mode", "meubles", "telephonie", "informatique", "optique"];

/** Business assumptions the admin can change live. Defaults come from lib/business.ts. */
export type ExpansionAssumptions = {
  commissionPct: number;
  partnershipMonths: number;
  visitCostDa: number;
  plansPerClientMonth: number;
};

/** Hard bounds so a typo in the console cannot produce absurd rankings. */
export const ASSUMPTION_BOUNDS: Record<keyof ExpansionAssumptions, { min: number; max: number; step: number }> = {
  commissionPct: { min: 0, max: 20, step: 0.5 },
  partnershipMonths: { min: 1, max: 60, step: 1 },
  visitCostDa: { min: 0, max: 100_000, step: 500 },
  plansPerClientMonth: { min: 0, max: 3, step: 0.1 },
};

export type Opportunity = {
  rank: number;
  cellId: string;
  category: StoreCategory;
  lat: number;
  lng: number;
  /** Commune of the nearest partner store: a readable label, not an address. */
  zone: string;
  /** Distance-decayed demand from clients unserved in this category. */
  dK: number;
  /** Clients within 1 km of the cell with no partner of this category within 1 km of them. */
  unservedClients1km: number;
  partners1km: number;
  nearestPartnerM: number | null;
  /** Ids of partner stores within 1 km (drawn as links on the map). */
  partnerIds1km: string[];
  basketDa: number;
  /** One-off acquisition cost: visit cost / (1 + partners within 1 km). */
  acqCostDa: number;
  /** Expected monthly contribution, acquisition amortised over the partnership. */
  expectedDa: number;
};

export type HeatCell = { lat: number; lng: number; expectedDa: number };

export type ExpansionPartner = { id: string; name: string; category: string; commune: string; lat: number; lng: number };

export type ExpansionResult = {
  generatedAt: string;
  /** When scripts/score-grid.ts last wrote expansion_grid; null if the grid was never scored. */
  scoredAt: string | null;
  assumptions: ExpansionAssumptions;
  category: StoreCategory | null;
  cellM: number;
  nmsRadiusM: number;
  positiveCells: number;
  /** Opportunities left after non-maximum suppression (the list below is capped, this is not). */
  distinctOpportunities: number;
  totalExpectedDa: number;
  clients: number;
  opportunities: Opportunity[];
  /** Positive cells of the selected category (all categories: best value per cell). */
  heat: HeatCell[];
  partners: ExpansionPartner[];
};
