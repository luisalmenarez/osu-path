/*
 * Mods as osu!path counts them, shared by the lists (features/recommendations) and the map
 * catalog (src/lib/map-catalog-entries.ts), so a map has the same key in both.
 */

/** Mods that don't change difficulty or pp enough to split a map in two. */
const IGNORED_MODS = ['CL', 'SD', 'PF', 'NF', 'TD'];

/** NC counts as DT, and mods that don't change difficulty are dropped. */
export function canonicalMods(mods: string[]): string[] {
  const kept = mods
    .map((mod) => (mod === 'NC' ? 'DT' : mod))
    .filter((mod) => !IGNORED_MODS.includes(mod));
  return [...new Set(kept)].sort();
}

/** How much faster the map plays: like the profile (osu!path 002), only DT; HT isn't adjusted yet. */
export const speedRate = (mods: string[]) => (mods.includes('DT') || mods.includes('NC') ? 1.5 : 1);
