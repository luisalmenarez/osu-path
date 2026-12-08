import 'server-only';

import { unstable_cache } from 'next/cache';
import { cache } from 'react';

import { env } from '@/lib/env';

import type { OsuApi } from './api';
import { createOsuClient, type UserLookup } from './client';
import { mockFetch } from './mock-fetch';
import { sharedOsuLimiter } from './shared-limiter';

/*
 * The osu! API for the app's loaders, with Next's data cache keyed by the arguments, never by the
 * token (docs/decisions.md, osu!path 005 and 011). The client is one per server instance, so its token
 * serves every request until it expires; its pace is shared by every instance through Postgres
 * when there is one (osu!path 016).
 */

const DAY_SECONDS = 86_400;
const MINUTE_SECONDS = 60;
const TIMEOUT_MS = 10_000;

const client = createOsuClient({
  clientId: env.OSU_CLIENT_ID,
  clientSecret: env.OSU_CLIENT_SECRET,
  // The snapshot never reaches osu!: no pace to keep. Without a database, the instance's own.
  rateLimit: env.OSU_API_MOCK ? null : undefined,
  limiter: !env.OSU_API_MOCK && env.DATABASE_URL ? sharedOsuLimiter() : undefined,
  fetch: env.OSU_API_MOCK
    ? mockFetch
    : (input, init) =>
        fetch(input, { ...init, cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) }),
});

// The snapshot and the real API never share an entry.
const source = env.OSU_API_MOCK ? 'mock' : 'live';
const forSeconds = (name: string, seconds: number) => ({
  keyParts: [`osu:${name}`, source],
  options: { revalidate: seconds },
});
const forDays = (name: string, days: number) => forSeconds(name, days * DAY_SECONDS);

const cached = {
  // The player's own data: fresh enough after a play, without asking osu! on every visit.
  user: forSeconds('user', 15 * MINUTE_SECONDS),
  ownBest: forSeconds('own-best', 15 * MINUTE_SECONDS),
  // The plays of the last 24 hours: short, so a play shows up minutes after it ends (osu!path 030).
  recent: forSeconds('recent', 5 * MINUTE_SECONDS),
  best: forDays('best', 1),
  mostPlayed: forDays('most-played', 1),
  ranking: forDays('ranking', 1),
  // A ranked map's stars almost never change: the cost is paid once (osu!path 013).
  attributes: forDays('attributes', 30),
};

export const osu: OsuApi = {
  /** pp and ranks change with every play: kept 15 minutes. */
  getUser: unstable_cache(
    (lookup: UserLookup) => client.getUser(lookup),
    cached.user.keyParts,
    cached.user.options,
  ),
  /** The player's own top: kept 15 minutes, and asked once per request (profile and lists). */
  getBestScores: cache(
    unstable_cache(
      (userId: number) => client.getBestScores(userId),
      cached.ownBest.keyParts,
      cached.ownBest.options,
    ),
  ),
  /** The plays of the last 24 hours, failed ones too: kept 5 minutes. */
  getRecentScores: unstable_cache(
    (userId: number) => client.getRecentScores(userId),
    cached.recent.keyParts,
    cached.recent.options,
  ),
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
  /** A beatmap's attributes with some mods: 30 days, whatever the token. */
  getBeatmapAttributes: unstable_cache(
    (beatmapId: number, mods: string[]) => client.getBeatmapAttributes(beatmapId, mods),
    cached.attributes.keyParts,
    cached.attributes.options,
  ),
};
