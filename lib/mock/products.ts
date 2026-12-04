// SYNTHETIC DEMO CATALOGUE for the fictional "Boutique Nour" (lib/mock/stores.ts). Prices are typical
// Algiers retail prices in DA, set by us for the demo; not a real store's catalogue.
import { CAISSE_STORE_ID, type Product } from "@/lib/caisse/types";

type Seed = Omit<Product, "id" | "active">;

const items: Seed[] = [
  { name: "Veste en denim", category: "Vestes", priceDa: 8_000, stock: 6 },
  { name: "Manteau en laine", category: "Vestes", priceDa: 15_000, stock: 4 },
  { name: "Robe kabyle brodée", category: "Robes", priceDa: 12_000, stock: 3 },
  { name: "Caftan de soirée", category: "Robes", priceDa: 24_000, stock: 2 },
  { name: "Jean slim", category: "Pantalons", priceDa: 4_800, stock: 10 },
  { name: "Baskets blanches", category: "Chaussures", priceDa: 9_500, stock: 8 },
  { name: "Sac en cuir", category: "Accessoires", priceDa: 6_500, stock: 5 },
  { name: "Foulard en soie", category: "Accessoires", priceDa: 2_500, stock: 12 },
];

export function seedProductRows() {
  return items.map((p, i) => ({ id: `pr-nour-${i + 1}`, storeId: CAISSE_STORE_ID, active: true, ...p }));
}
