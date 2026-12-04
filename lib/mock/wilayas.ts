// The 58 wilayas of Algeria (official numbering). Public reference data, not personal data.
export const WILAYAS = [
  "Adrar", "Chlef", "Laghouat", "Oum El Bouaghi", "Batna", "Béjaïa", "Biskra", "Béchar",
  "Blida", "Bouira", "Tamanrasset", "Tébessa", "Tlemcen", "Tiaret", "Tizi Ouzou", "Alger",
  "Djelfa", "Jijel", "Sétif", "Saïda", "Skikda", "Sidi Bel Abbès", "Annaba", "Guelma",
  "Constantine", "Médéa", "Mostaganem", "M’Sila", "Mascara", "Ouargla", "Oran", "El Bayadh",
  "Illizi", "Bordj Bou Arréridj", "Boumerdès", "El Tarf", "Tindouf", "Tissemsilt", "El Oued",
  "Khenchela", "Souk Ahras", "Tipaza", "Mila", "Aïn Defla", "Naâma", "Aïn Témouchent",
  "Ghardaïa", "Relizane", "Timimoun", "Bordj Badji Mokhtar", "Ouled Djellal", "Béni Abbès",
  "In Salah", "In Guezzam", "Touggourt", "Djanet", "El M’Ghair", "El Meniaa",
] as const;

export type Wilaya = (typeof WILAYAS)[number];

/** Shown before the user types (matches the Figma A03b frame). */
export const SUGGESTED_WILAYAS: readonly Wilaya[] = ["Alger", "Boumerdès", "Tipaza", "Blida"];

/** Small demo list. Other wilayas fall back to their chef-lieu. */
const COMMUNES: Partial<Record<Wilaya, readonly string[]>> = {
  Alger: ["Alger-Centre", "Bab El Oued", "Hussein Dey", "Kouba", "Bir Mourad Raïs", "Dar El Beïda"],
  Boumerdès: ["Boumerdès", "Bordj Menaïel", "Dellys", "Boudouaou"],
  Tipaza: ["Tipaza", "Cherchell", "Koléa", "Hadjout"],
  Blida: ["Blida", "Boufarik", "Larbaâ", "Ouled Yaïch"],
};

export function communesOf(wilaya: Wilaya | null): readonly string[] {
  if (!wilaya) return [];
  return COMMUNES[wilaya] ?? [wilaya];
}

/** Accent- and case-insensitive search. */
export function searchWilayas(query: string): readonly Wilaya[] {
  const q = normalize(query.trim());
  if (!q) return SUGGESTED_WILAYAS;
  return WILAYAS.filter((w) => normalize(w).includes(q));
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
