import 'server-only';

import { unstable_cache } from 'next/cache';
import { cache } from 'react';

import { env } from '@/lib/env';

import { createOsuClient, OsuApiError } from './client';
import { mockFetch } from './mock-fetch';

/*
 * The osu! API for the app's loaders, with Next's data cache keyed by the arguments, never by the
 * token (docs/decisions.md, osu!path 005). The client is one per server instance, so its token
 * serves every request until it expires.
 */

const DAY_SECONDS = 86_400;
const TIMEOUT_MS = 10_000;
const PARALLEL_CALLS = 5;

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

export const osu = {
  /** Never cached: pp and ranks change with every play. */
  getUser: client.getUser,
  /** The player's own top, fresh, and fetched once per request for the profile and the lists. */
  getBestScores: cache((userId: number) => client.getBestScores(userId)),
  /** Another player's top, kept a day. */
  getCachedBestScores: unstable_cache(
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

/** Attributes, or null for a beatmap the API has none for (404). */
export function attributesOrNull(beatmapId: number, mods: string[]) {
  return osu.getBeatmapAttributes(beatmapId, mods).catch((error: unknown) => {
    if (error instanceof OsuApiError && error.status === 404) return null;
    throw error;
  });
}

/** Runs `task` over `items`, a few at a time, so a cold page doesn't flood the API. */
export async function inBatches<T, R>(items: T[], task: (item: T) => Promise<R>) {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += PARALLEL_CALLS) {
    results.push(...(await Promise.all(items.slice(start, start + PARALLEL_CALLS).map(task))));
  }
  return results;
}

/** An error that means "osu! didn't answer": the loaders show a state for it instead of failing. */
export const isUnavailable = (error: unknown): error is Error =>
  error instanceof OsuApiError ||
  (error instanceof Error && ['TimeoutError', 'AbortError', 'TypeError'].includes(error.name));
