/*
 * scripts/data/map-attributes.json: the attributes the scripts have measured, by beatmap and
 * mods ("123:DTHD": [stars, aim, speed]), so `bun run osu:reference` can rebuild the table of the
 * next step (docs/decisions.md, osu!path 013) without asking osu! again.
 */
import { readFile, writeFile } from 'node:fs/promises';

import { canonicalMods } from '../src/lib/osu-api/mods';

const FILE = new URL('./data/map-attributes.json', import.meta.url);

export type StoredAttributes = Record<string, [number, number, number]>;

export const attributesKey = (beatmapId: number, mods: string[]) =>
  `${beatmapId}:${canonicalMods(mods).join('')}`;

export async function readStore(): Promise<StoredAttributes> {
  return JSON.parse(await readFile(FILE, 'utf8')) as StoredAttributes;
}

/** Adds what was measured, keeping the file sorted so its diff stays readable. */
export async function addToStore(measured: StoredAttributes): Promise<number> {
  const store = { ...(await readStore()), ...measured };
  const sorted = Object.fromEntries(Object.entries(store).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(FILE, `${JSON.stringify(sorted)}\n`);
  return Object.keys(sorted).length;
}
