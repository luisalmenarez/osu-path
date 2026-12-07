/*
 * `bun run osu:calls <username> [--out lists.json]`: a profile and its lists as a cold page would
 * load them, against the real osu! API, with every call counted by kind and the time it took.
 * --out saves the lists and the next step, to compare two versions of the rules. Needs
 * OSU_CLIENT_ID and OSU_CLIENT_SECRET in .env (Bun loads it); they are never printed.
 */
import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

import { loadProfile } from '../src/features/profile/load-profile';
import { listsInput, loadMapLists } from '../src/features/recommendations/load-lists';
import { plainApi } from '../src/lib/osu-api/api';
import { createOsuClient } from '../src/lib/osu-api/client';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: 'string' } },
});
const query = positionals[0]?.trim();
const clientId = process.env['OSU_CLIENT_ID'];
const clientSecret = process.env['OSU_CLIENT_SECRET'];
if (!query || !clientId || !clientSecret) {
  console.error(
    'Usage: bun run osu:calls <username> [--out lists.json], with the osu! keys in .env',
  );
  process.exit(1);
}

const KINDS: [string, RegExp][] = [
  ['token', /\/oauth\/token/],
  ['usuario', /\/users\/[^/]+\/osu$/],
  ['tops', /\/scores\/best/],
  ['más jugados', /\/most_played/],
  ['ranking del país', /\/rankings\//],
  ['atributos', /\/attributes$/],
];
const calls = new Map<string, number>();
const client = createOsuClient({
  clientId,
  clientSecret,
  fetch: (input, init) => {
    const path = new URL(String(input)).pathname;
    const kind = KINDS.find(([, pattern]) => pattern.test(path))?.[0] ?? path;
    calls.set(kind, (calls.get(kind) ?? 0) + 1);
    return fetch(input, init);
  },
});
// Like the app (src/lib/osu-api/server.ts): the player's own top once for the profile and lists.
const ownTops = new Map<number, ReturnType<typeof client.getBestScores>>();
const api = {
  ...plainApi(client),
  getBestScores: (id: number) => {
    if (!ownTops.has(id)) ownTops.set(id, client.getBestScores(id));
    return ownTops.get(id)!;
  },
};

const started = performance.now();
const profile = await loadProfile(api, query);
if (profile.status !== 'ok') {
  console.error(`No profile for ${query}: ${profile.status}`);
  process.exit(1);
}
const profileMs = performance.now() - started;
const lists = await loadMapLists(api, listsInput(profile.player, profile.profile));
const totalMs = performance.now() - started;

const total = [...calls.values()].reduce((sum, n) => sum + n, 0);
console.log(`${profile.player.username}: ${total} llamadas en frío`);
for (const [kind, count] of calls) console.log(`  ${kind}: ${count}`);
console.log(
  `Perfil en ${(profileMs / 1000).toFixed(1)} s; con las listas, ${(totalMs / 1000).toFixed(1)} s`,
);
console.log(
  `Siguiente paso: ${profile.profile.nextStep.title} — ${profile.profile.nextStep.reason}`,
);

if (values.out && lists.status === 'ok') {
  const keep = (maps: { key: string; title: string; version: string; mods: string[] }[]) =>
    maps.map((m) => `${m.title} [${m.version}] ${m.mods.join('') || 'NM'} · ${m.key}`);
  await writeFile(
    values.out,
    JSON.stringify(
      {
        nextStep: profile.profile.nextStep,
        estilo: keep(lists.style),
        pulir: keep(lists.polish),
        robar: keep(lists.steal),
      },
      null,
      2,
    ),
  );
  console.log(`Listas en ${values.out}`);
}
