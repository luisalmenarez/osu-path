import 'server-only';

import { unstable_cache } from 'next/cache';
import { cache } from 'react';

import { env } from '@/lib/env';

import type { OsuApi } from './api';
import { createOsuClient } from './client';
import { mockFetch } from './mock-fetch';

/*
 * The osu! API for the app's loaders, with Next's data cache keyed by the arguments, never by the
 * token (docs/decisions.md, osu!path 005). The client is one per server instance, so its token
 * serves every request until it expires.
 */

const DAY_SECONDS = 86_400;
const TIMEOUT_MS = 10_000;

const client = createOsuClient({
  clientId: env.OSU_CLIENT_ID,
  clientSecret: env.OSU_CLIENT_SECRET,
  fetch: env.OSU_API_MOCK
    ? mockFetch
    : (input, init) =>
        fetch(input, { ...init, cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) }),
});

// The snapshot and the real API never share an entry.
const source = env.OSU_API_MOCK ? 'mock' : 'live';
const forDays = (name: string, days: number) => ({
  keyParts: [`osu:${name}`, source],
  options: { revalidate: days * DAY_SECONDS },
});

const cached = {
  best: forDays('best', 1),
  mostPlayed: forDays('most-played', 1),
  ranking: forDays('ranking', 1),
  attributes: forDays('attributes', 7),
};

export const osu: OsuApi = {
  /** Never cached: pp and ranks change with every play. */
  getUser: client.getUser,
  /** The player's own top, fresh, and fetched once per request for the profile and the lists. */
  getBestScores: cache((userId: number) => client.getBestScores(userId)),
  /** Another player's top, kept a day. */
  getNearbyBestScores: unstable_cache(
    (userId: number) => client.getBestScores(userId),
    cached.best.keyParts,
    cached.best.options,
  ),
  getMostPlayed: unstable_cache(
    (userId: number, page: number) => client.getMostPlayed(userId, page),
    cached.mostPlayed.keyParts,
    cached.mostPlayed.options,
  ),
  getCountryRanking: unstable_cache(
    (country: string, page: number) => client.getCountryRanking(country, page),
    cached.ranking.keyParts,
    cached.ranking.options,
  ),
  /** A beatmap's attributes with some mods don't change: a week, whatever the token. */
  getBeatmapAttributes: unstable_cache(
    (beatmapId: number, mods: string[]) => client.getBeatmapAttributes(beatmapId, mods),
    cached.attributes.keyParts,
    cached.attributes.options,
  ),
};
