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
export const DEMO_POSITION: { readonly lat: number; readonly lng: number } = { lat: 36.77, lng: 3.056 };

const H = "Sam–Jeu · 9h–19h";

export const seedStores: PartnerStore[] = [
  { id: "st-boutique-nour", name: "Boutique Nour", category: "mode", address: "Rue Didouche Mourad", commune: "Alger Centre", wilaya: "Alger", lat: 36.765, lng: 3.05, openingHours: H, maxBasketDa: 40_000 },
  { id: "st-electro-center", name: "Électro Center", category: "electromenager", address: "Cité 5 Juillet", commune: "Bab Ezzouar", wilaya: "Alger", lat: 36.7213, lng: 3.1847, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-studio-meuble", name: "Studio Meuble", category: "meubles", address: "Boulevard Garidi", commune: "Kouba", wilaya: "Alger", lat: 36.728, lng: 3.083, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-nomade-mobile", name: "Nomade Mobile", category: "telephonie", address: "Rue des Frères Oughlis", commune: "Hydra", wilaya: "Alger", lat: 36.7442, lng: 3.0277, openingHours: H, maxBasketDa: 80_000 },
  { id: "st-pixel-info", name: "Pixel Informatique", category: "informatique", address: "Chemin Mohamed Gacem", commune: "El Biar", wilaya: "Alger", lat: 36.7697, lng: 3.0303, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-optique-clarte", name: "Optique Clarté", category: "optique", address: "Rue Mohamed Belouizdad", commune: "Belouizdad", wilaya: "Alger", lat: 36.7534, lng: 3.0697, openingHours: H, maxBasketDa: 40_000 },
  { id: "st-maison-confort", name: "Maison Confort", category: "meubles", address: "Route de Dely Brahim", commune: "Chéraga", wilaya: "Alger", lat: 36.7593, lng: 2.9585, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-atelier-kenza", name: "Atelier Kenza", category: "mode", address: "Centre commercial", commune: "Ben Aknoun", wilaya: "Alger", lat: 36.7575, lng: 3.0156, openingHours: H, maxBasketDa: 40_000 },
  { id: "st-froid-maison", name: "Froid & Maison", category: "electromenager", address: "Rue Tripoli", commune: "Hussein Dey", wilaya: "Alger", lat: 36.741, lng: 3.095, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-connect-tel", name: "Connect Tel", category: "telephonie", address: "Rue Ahmed Ouaked", commune: "Bir Mourad Raïs", wilaya: "Alger", lat: 36.7356, lng: 3.0496, openingHours: H, maxBasketDa: 80_000 },
  { id: "st-tech-hub", name: "Tech Hub", category: "informatique", address: "Zone d’activités", commune: "Dar El Beïda", wilaya: "Alger", lat: 36.7139, lng: 3.2125, openingHours: H, maxBasketDa: 150_000 },
  { id: "st-regard-optique", name: "Regard Optique", category: "optique", address: "Rue principale", commune: "Rouiba", wilaya: "Alger", lat: 36.738, lng: 3.2804, openingHours: H, maxBasketDa: 40_000 },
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
