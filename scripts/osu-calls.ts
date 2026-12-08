/*
 * `bun run osu:calls <username> [--out lists.json]`: a profile and its lists as a cold page would
 * load them, against the real osu! API, with every call counted by kind and the time it took.
 * --out saves the lists and the next step, to compare two versions of the rules. Every attribute
 * it measures goes to scripts/data/map-attributes.json, for `bun run osu:reference`. Needs
 * OSU_CLIENT_ID and OSU_CLIENT_SECRET in .env (Bun loads it); they are never printed.
 * `--vs <other>` measures a comparison instead: both profiles and the first player's map list
 * against the other's top (/comparar/<username>/<other>). `--recent` measures the recent plays'
 * page (/u/<username>/recientes, osu!path 030) and prints "Para repetir". `--snapshot` measures
 * the daily cron's snapshot of one tracked player (osu!path 031).
 */
import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

import { loadProfile } from '../src/features/profile/load-profile';
import { loadRecent } from '../src/features/profile/load-recent';
import {
  listsInput,
  loadMapLists,
  loadRivalMaps,
} from '../src/features/recommendations/load-lists';
import { getDictionary } from '../src/lib/i18n/dictionaries';
import { plainApi } from '../src/lib/osu-api/api';
import { createOsuClient } from '../src/lib/osu-api/client';
import { loadSnapshot } from '../src/lib/player-snapshot';
import { addToStore, attributesKey, type StoredAttributes } from './attribute-store';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string' },
    vs: { type: 'string' },
    recent: { type: 'boolean' },
    snapshot: { type: 'boolean' },
  },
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
  ['recientes', /\/scores\/recent/],
  ['más jugados', /\/most_played/],
  ['ranking del país', /\/rankings\//],
  ['atributos', /\/attributes$/],
];
const calls = new Map<string, number>();
const measured: StoredAttributes = {};
const client = createOsuClient({
  clientId,
  clientSecret,
  fetch: async (input, init) => {
    const path = new URL(String(input)).pathname;
    const kind = KINDS.find(([, pattern]) => pattern.test(path))?.[0] ?? path;
    calls.set(kind, (calls.get(kind) ?? 0) + 1);
    const response = await fetch(input, init);
    const beatmap = /\/beatmaps\/(\d+)\/attributes$/.exec(path)?.[1];
    if (beatmap && response.ok) {
      const { mods } = JSON.parse(String(init?.body)) as { mods: string[] };
      const { attributes: a } = (await response.clone().json()) as {
        attributes: { star_rating: number; aim_difficulty: number; speed_difficulty: number };
      };
      measured[attributesKey(Number(beatmap), mods)] = [
        a.star_rating,
        a.aim_difficulty,
        a.speed_difficulty,
      ];
    }
    return response;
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

const countCalls = () => [...calls.values()].reduce((sum, n) => sum + n, 0);

if (values.snapshot) {
  // The cron knows the player's ID: the name is looked up first, and that call isn't counted.
  const user = await client.getUser({ username: query });
  if (!user) {
    console.error(`No player ${query}`);
    process.exit(1);
  }
  calls.clear();
  const started = performance.now();
  await loadSnapshot(api, user.id);
  const ms = performance.now() - started;
  console.log(
    `Foto diaria de ${user.username}: ${countCalls() - (calls.get('token') ?? 0)} llamadas`,
  );
  for (const [kind, count] of calls) console.log(`  ${kind}: ${count}`);
  console.log(`En ${(ms / 1000).toFixed(1)} s`);
  process.exit(0);
}

if (values.recent) {
  const started = performance.now();
  const recent = await loadRecent(api, query);
  if (recent.status !== 'ok') {
    console.error(`No recent plays for ${query}: ${recent.status}`);
    process.exit(1);
  }
  const { t, f } = getDictionary('es');
  console.log(`${recent.player.username} (recientes): ${countCalls()} llamadas en frío`);
  for (const [kind, count] of calls) console.log(`  ${kind}: ${count}`);
  console.log(`En ${((performance.now() - started) / 1000).toFixed(1)} s`);
  const { plays, passes, bestPp, intoTop } = recent.summary;
  console.log(
    `Sesión: ${plays} plays, ${passes} pasadas, mejor ${bestPp ?? '—'} pp, ${intoTop} al top`,
  );
  console.log('Para repetir:');
  for (const { play, reason } of recent.replay) {
    console.log(
      `  ${play.title} [${play.version}] ${play.mods.join('') || 'NM'}: ${t.recent.reason(reason, f)}`,
    );
  }
  process.exit(0);
}

if (values.vs) {
  const started = performance.now();
  // Like the page: both profiles at once, then the map list.
  const [first, second] = await Promise.all([loadProfile(api, query), loadProfile(api, values.vs)]);
  if (first.status !== 'ok' || second.status !== 'ok') {
    console.error(`No comparison: ${first.status} vs ${second.status}`);
    process.exit(1);
  }
  const profilesMs = performance.now() - started;
  const rival = await loadRivalMaps(
    api,
    { userId: first.player.id, comfort: first.profile.comfort },
    second.topPlays,
  );
  const totalMs = performance.now() - started;
  console.log(
    `${first.player.username} vs ${second.player.username}: ${countCalls()} llamadas en frío`,
  );
  for (const [kind, count] of calls) console.log(`  ${kind}: ${count}`);
  console.log(
    `Perfiles en ${(profilesMs / 1000).toFixed(1)} s; con los mapas, ${(totalMs / 1000).toFixed(1)} s (${rival.maps.length} mapas)`,
  );
  process.exit(0);
}

const started = performance.now();
const profile = await loadProfile(api, query);
if (profile.status !== 'ok') {
  console.error(`No profile for ${query}: ${profile.status}`);
  process.exit(1);
}
const profileMs = performance.now() - started;
const lists = await loadMapLists(api, listsInput(profile.player, profile.profile));
const totalMs = performance.now() - started;

const { t, f } = getDictionary('es');
console.log(`${profile.player.username}: ${countCalls()} llamadas en frío`);
for (const [kind, count] of calls) console.log(`  ${kind}: ${count}`);
console.log(
  `Perfil en ${(profileMs / 1000).toFixed(1)} s; con las listas, ${(totalMs / 1000).toFixed(1)} s`,
);
console.log(
  `Siguiente paso: ${t.nextStep.title[profile.profile.nextStep.key]} — ${t.nextStep.reason(profile.profile.nextStep, f)}`,
);
const stored = await addToStore(measured);
console.log(
  `${Object.keys(measured).length} atributos medidos; ${stored} guardados para osu:reference`,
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
