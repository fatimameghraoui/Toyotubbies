// SYNTHETIC DEMO DATA — fictional partner stores. Names are invented; each store is placed at the
// approximate centre of a real Alger neighbourhood so the map looks realistic. Not real businesses.

export type StoreCategory = "electromenager" | "mode" | "meubles" | "telephonie" | "informatique" | "optique";

export type PartnerStore = {
  id: string;
  name: string;
  category: StoreCategory;
  address: string;
  commune: string;
  wilaya: string;
  lat: number;
  lng: number;
  openingHours: string;
  /** Largest basket the store accepts with Qist. */
  maxBasketDa: number;
};

export type StoreWithDistance = PartnerStore & { distanceKm: number };

/** Demo client position (Alger Centre) when the browser location is not shared. */
export const DEMO_POSITION: { readonly lat: number; readonly lng: number } = { lat: 36.7489, lng: 3.0524 };

const H = "Sam–Jeu · 9h–19h";

// Three clusters (Alger Centre 4, Bab Ezzouar 4, Chéraga 4), coordinates scattered ±0.008° around each
// zone centre. Deliberate gap: no telephonie store in Bab Ezzouar (the expansion engine must find it).
// Street names are real streets of the commune; the pins are approximate, not on the exact address.
export const seedStores: PartnerStore[] = [
  // Alger Centre
  { id: "st-boutique-nour", name: "Boutique Nour", category: "mode", address: "Rue Didouche Mourad", commune: "Alger Centre", wilaya: "Alger", lat: 36.7526, lng: 3.0516, openingHours: H, maxBasketDa: 40_000 },
  { id: "st-pixel-info", name: "Pixel Informatique", category: "informatique", address: "Rue Khelifa Boukhalfa", commune: "Alger Centre", wilaya: "Alger", lat: 36.7535, lng: 3.0568, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-studio-meuble", name: "Studio Meuble", category: "meubles", address: "Boulevard Amirouche", commune: "Alger Centre", wilaya: "Alger", lat: 36.7461, lng: 3.0645, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-connect-tel", name: "Connect Tel", category: "telephonie", address: "Rue Abane Ramdane", commune: "Alger Centre", wilaya: "Alger", lat: 36.7528, lng: 3.0648, openingHours: H, maxBasketDa: 80_000 },
  // Bab Ezzouar (no telephonie)
  { id: "st-electro-center", name: "Électro Center", category: "electromenager", address: "Cité 5 Juillet", commune: "Bab Ezzouar", wilaya: "Alger", lat: 36.7228, lng: 3.1837, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-tech-hub", name: "Tech Hub", category: "informatique", address: "Cité Sorecal", commune: "Bab Ezzouar", wilaya: "Alger", lat: 36.7133, lng: 3.1827, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-regard-optique", name: "Regard Optique", category: "optique", address: "Cité Rabia Tahar", commune: "Bab Ezzouar", wilaya: "Alger", lat: 36.7249, lng: 3.1822, openingHours: H, maxBasketDa: 40_000 },
  { id: "st-atelier-kenza", name: "Atelier Kenza", category: "mode", address: "Cité Djorf", commune: "Bab Ezzouar", wilaya: "Alger", lat: 36.7109, lng: 3.1819, openingHours: H, maxBasketDa: 40_000 },
  // Chéraga
  { id: "st-maison-confort", name: "Maison Confort", category: "meubles", address: "Route de Dely Brahim", commune: "Chéraga", wilaya: "Alger", lat: 36.7641, lng: 2.9575, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-nomade-mobile", name: "Nomade Mobile", category: "telephonie", address: "Route de Staouéli", commune: "Chéraga", wilaya: "Alger", lat: 36.7626, lng: 2.9568, openingHours: H, maxBasketDa: 80_000 },
  { id: "st-froid-maison", name: "Froid & Maison", category: "electromenager", address: "Cité Amara", commune: "Chéraga", wilaya: "Alger", lat: 36.7617, lng: 2.9512, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-optique-clarte", name: "Optique Clarté", category: "optique", address: "Route de Bouchaoui", commune: "Chéraga", wilaya: "Alger", lat: 36.7703, lng: 2.9631, openingHours: H, maxBasketDa: 40_000 },
];

/** Great-circle distance in km (haversine). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function withDistances(
  stores: PartnerStore[],
  from: { lat: number; lng: number },
  filter: { category?: StoreCategory | null; q?: string | null } = {},
): StoreWithDistance[] {
  const q = filter.q?.trim().toLowerCase();
  return stores
    .filter((s) => !filter.category || s.category === filter.category)
    .filter((s) => !q || `${s.name} ${s.commune} ${s.address}`.toLowerCase().includes(q))
    .map((s) => ({ ...s, distanceKm: Math.round(distanceKm(from, s) * 10) / 10 }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
