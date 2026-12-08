/*
 * `bun run osu:snapshot`: rebuilds the snapshot the mock mode answers the lists from
 * (src/lib/osu-api/fixtures/almeisz-nearby.json), with the current rules. The profile stays the
 * one in almeisz.json; the ranking, the nearby tops, the most played maps and the attributes the
 * lists ask for come from the real osu! API, recorded as the lists read them, plus the ranking
 * pages of the nearby page's goals: the realistic one and the next round rank (osu!path 019 and
 * 022). Needs
 * OSU_CLIENT_ID and OSU_CLIENT_SECRET in .env (Bun loads it); they are never printed.
 * `--rival SCT_WyZN` records only the comparisons' second player (fixtures/rival.json), and
 * `--recent` only AlmeisZ's plays of the last 24 hours (fixtures/almeisz-recent.json, osu!path 030).
 */
import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

import { loadLadder } from '../src/features/ladder/load-ladder';
import { defaultGoal } from '../src/features/ladder/rules';
import { loadProfile } from '../src/features/profile/load-profile';
import { listsInput, loadMapLists } from '../src/features/recommendations/load-lists';
import { type OsuApi, plainApi } from '../src/lib/osu-api/api';
import { createOsuClient } from '../src/lib/osu-api/client';
import fixture from '../src/lib/osu-api/fixtures/almeisz.json';
import { mockFetch } from '../src/lib/osu-api/mock-fetch';

const clientId = process.env['OSU_CLIENT_ID'];
const clientSecret = process.env['OSU_CLIENT_SECRET'];
if (!clientId || !clientSecret) {
  console.error('Set OSU_CLIENT_ID and OSU_CLIENT_SECRET in .env first.');
  process.exit(1);
}

const mock = plainApi(
  createOsuClient({ clientId: '1', clientSecret: 'x', fetch: mockFetch, rateLimit: null }),
);
const live = plainApi(createOsuClient({ clientId, clientSecret }));

const recorded = {
  ranking: {} as Record<number, unknown>,
  tops: {} as Record<number, unknown>,
  mostPlayed: [] as unknown[],
  attributes: {} as Record<string, unknown>,
};

// The player from the snapshot; everything around them from the real API, recorded.
const api: OsuApi = {
  getUser: mock.getUser,
  getBestScores: mock.getBestScores,
  getRecentScores: mock.getRecentScores,
  async getCountryRanking(country, page) {
    const result = await live.getCountryRanking(country, page);
    recorded.ranking[page ?? 1] = {
      cursor: result.nextPage ? { page: result.nextPage } : null,
      ranking: result.players,
    };
    return result;
  },
  async getNearbyBestScores(userId) {
    const scores = await live.getNearbyBestScores(userId);
    recorded.tops[userId] = scores;
    return scores;
  },
  async getMostPlayed(userId, page) {
    const played = await live.getMostPlayed(userId, page);
    recorded.mostPlayed.push(...played);
    return played;
  },
  async getBeatmapAttributes(beatmapId, mods = []) {
    const attributes = await live.getBeatmapAttributes(beatmapId, mods);
    recorded.attributes[`${beatmapId}:${mods.join(',')}`] = attributes;
    return attributes;
  },
};

// --rival <name>: only the second player of the comparisons, to rival.json (profile and its attributes).
const { values } = parseArgs({
  options: { rival: { type: 'string' }, recent: { type: 'boolean' } },
});
if (values.recent) {
  // The schema keeps only the fields the app reads.
  const scores = await live.getRecentScores(fixture.user.id);
  await writeFile(
    new URL('../src/lib/osu-api/fixtures/almeisz-recent.json', import.meta.url),
    `${JSON.stringify({ capturedAt: new Date().toISOString(), scores })}\n`,
  );
  console.log(`Recent: ${scores.length} plays`);
  process.exit(0);
}
if (values.rival) {
  const rival = {
    user: null as unknown,
    scores: [] as unknown[],
    attributes: {} as typeof recorded.attributes,
  };
  const result = await loadProfile(
    {
      ...live,
      async getUser(lookup) {
        return (rival.user = await live.getUser(lookup));
      },
      async getBestScores(userId) {
        return (rival.scores = await live.getBestScores(userId));
      },
      async getBeatmapAttributes(beatmapId, mods = []) {
        const attributes = await live.getBeatmapAttributes(beatmapId, mods);
        rival.attributes[`${beatmapId}:${mods.join(',')}`] = attributes;
        return attributes;
      },
    },
    values.rival,
  );
  if (result.status !== 'ok') throw new Error(`No profile for ${values.rival}: ${result.status}`);
  await writeFile(
    new URL('../src/lib/osu-api/fixtures/rival.json', import.meta.url),
    `${JSON.stringify({ capturedAt: new Date().toISOString(), ...rival })}\n`,
  );
  console.log(`Rival: ${result.player.username}, ${rival.scores.length} scores`);
  process.exit(0);
}

const profile = await loadProfile(api, fixture.user.username);
if (profile.status !== 'ok') throw new Error(`The snapshot's profile is ${profile.status}`);
const lists = await loadMapLists(api, listsInput(profile.player, profile.profile));
if (lists.status !== 'ok') throw new Error(`No lists: ${lists.status}`);
const { player } = profile;
// The nearby page's goals: the realistic one (the pages its search reads) and the next round rank.
const countryRank = player.country_rank;
const round = defaultGoal(countryRank);
if (round && countryRank) {
  for (const goal of ['realistic', round] as const) {
    await loadLadder(api, {
      userId: player.id,
      countryCode: player.countryCode,
      countryRank,
      pp: player.pp,
      goal,
    });
  }
}

await writeFile(
  new URL('../src/lib/osu-api/fixtures/almeisz-nearby.json', import.meta.url),
  `${JSON.stringify({ capturedAt: new Date().toISOString(), ...recorded })}\n`,
);
console.log(
  `Snapshot: estilo ${lists.style.length}, pulir ${lists.polish.length}, robar ${lists.steal.length}`,
);
