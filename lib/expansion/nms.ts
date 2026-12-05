// Greedy non-maximum suppression, shared by scripts/score-grid.ts and the /admin/expansion API.
// No imports: scripts load this file directly with Node's type stripping.
//
// Candidates must arrive best-first. Within each category a cell is kept only if no ALREADY-KEPT cell
// of the same category is a neighbour (neighbour pairs come from PostGIS ST_DWithin, never from JS maths).

/** Two picks closer than the 1 km service radius would reach the same clients. */
export const NMS_RADIUS_M = 1000;

export type NmsCandidate = { cell_id: string; category: string };
export type NeighbourPair = { category: string; a: string; b: string };

export function nonMaxSuppression<T extends NmsCandidate>(sortedBestFirst: T[], pairs: NeighbourPair[]): T[] {
  const neighbours = new Map<string, Set<string>>();
  for (const { category, a, b } of pairs) {
    const key = `${category}|${a}`;
    let set = neighbours.get(key);
    if (!set) neighbours.set(key, (set = new Set()));
    set.add(b);
  }

  const keptByCategory = new Map<string, Set<string>>();
  const kept: T[] = [];
  for (const c of sortedBestFirst) {
    let keptHere = keptByCategory.get(c.category);
    if (!keptHere) keptByCategory.set(c.category, (keptHere = new Set()));
    const near = neighbours.get(`${c.category}|${c.cell_id}`);
    if (near && [...near].some((id) => keptHere.has(id))) continue;
    keptHere.add(c.cell_id);
    kept.push(c);
  }
  return kept;
}
