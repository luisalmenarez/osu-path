/*
 * `bun run osu:reference`: rebuilds the maps' median aim share by stars with mods, the reference
 * of the next step (src/features/profile/maps-aim-share.json), from the attributes measured so
 * far in scripts/data/map-attributes.json. No call to osu!. When to run it: osu!path 013.
 */
import { writeFile } from 'node:fs/promises';

import { aimShareTable } from '../src/features/profile/rules';
import { readStore } from './attribute-store';

const store = await readStore();
const maps = Object.values(store).map(([stars, aim, speed]) => ({ stars, aim, speed }));
const table = aimShareTable(maps);
await writeFile(
  new URL('../src/features/profile/maps-aim-share.json', import.meta.url),
  `${JSON.stringify(table, null, 2)}\n`,
);
console.log(`${maps.length} mapas medidos`);
for (const { from, share, maps: count } of table) {
  console.log(`  desde ${from.toFixed(1)}★: ${(share * 100).toFixed(1)} % de aim (${count} mapas)`);
}
