import type { z } from 'zod';

import { createRateLimiter, type RateLimiter } from './rate-limit';
import * as schema from './schema';

/*
 * Client of the osu! API v2 (https://osu.ppy.sh/docs/index.html), without React or Next.js so Bun
 * scripts use it too. The credentials come as arguments and never reach an error message.
 */

const OSU_URL = 'https://osu.ppy.sh';
/** Pins the Score format (docs/decisions.md, osu!path 001). */
export const OSU_API_VERSION = '20220705';
const TOKEN_MARGIN_MS = 60_000; // renewed a minute early, so no request carries a dead token
const MAX_RETRIES = 3; // after a 429: Retry-After, or 1, 2 and 4 s
const PAGE_SIZE = 100;
/**
 * osu! asks for about 60 requests a minute: every call of a client shares this pace. A cold
 * profile (~80 calls) goes in one burst, and the bucket refills one call a second.
 */
export const RATE_LIMIT = { limit: 60, windowMs: 60_000, burst: 80 };

export type OsuUser = z.infer<typeof schema.userSchema>;
export type OsuScore = z.infer<typeof schema.scoreSchema>;
export type OsuRecentScore = z.infer<typeof schema.recentScoreSchema>;
export type OsuAttributes = z.infer<typeof schema.attributesSchema>['attributes'];

export class OsuApiError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
  ) {
    super(`osu! API answered ${status} for ${path}`);
    this.name = 'OsuApiError';
  }
}

/** A user by numeric ID, or by name (the API takes it with an `@` prefix). */
export type UserLookup = { id: number } | { username: string };

export function createOsuClient(options: {
  clientId: string;
  clientSecret: string;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  /** The pace of the calls; null only for a fetch that never reaches osu! (the snapshot). */
  rateLimit?: { limit: number; windowMs: number } | null;
  /** A limiter of its own instead (the app's, shared by every instance: server.ts). */
  limiter?: RateLimiter;
}) {
  const doFetch = options.fetch ?? fetch;
  const sleep = options.sleep ?? ((ms: number) => new Promise((done) => setTimeout(done, ms)));
  const now = options.now ?? Date.now;
  const pace = options.rateLimit === undefined ? RATE_LIMIT : options.rateLimit;
  const limiter = options.limiter ?? (pace && createRateLimiter({ ...pace, now, sleep }));
  let token: { value: string; expiresAt: number } | undefined;
  let pending: Promise<string> | undefined;

  async function send(path: string, init: RequestInit): Promise<Response> {
    for (let attempt = 0; ; attempt++) {
      await limiter?.acquire();
      const response = await doFetch(`${OSU_URL}${path}`, init);
      if (response.status !== 429 || attempt === MAX_RETRIES) return response;
      const retryAfter = Number(response.headers.get('retry-after'));
      await sleep(retryAfter > 0 ? retryAfter * 1000 : 1000 * 2 ** attempt);
    }
  }

  async function requestToken(): Promise<string> {
    const response = await send('/oauth/token', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: options.clientId,
        client_secret: options.clientSecret,
        grant_type: 'client_credentials',
        scope: 'public',
      }),
    });
    if (!response.ok) throw new OsuApiError(response.status, '/oauth/token');
    const data = schema.tokenSchema.parse(await response.json());
    token = { value: data.access_token, expiresAt: now() + data.expires_in * 1000 };
    return token.value;
  }

  /** The token in memory while it lasts; concurrent callers share one request for a new one. */
  function getToken(): Promise<string> {
    if (token && now() < token.expiresAt - TOKEN_MARGIN_MS) return Promise.resolve(token.value);
    pending ??= requestToken().finally(() => (pending = undefined));
    return pending;
  }

  /** A GET, or a POST when there is a body; the response is validated before it is returned. */
  async function api<T extends z.ZodType>(responseSchema: T, path: string, body?: object) {
    const response = await send(`/api/v2${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await getToken()}`,
        'x-api-version': OSU_API_VERSION,
      },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) throw new OsuApiError(response.status, path);
    return responseSchema.parse(await response.json()) as z.infer<T>;
  }

  return {
    /** The player's osu! (standard) profile, or null if there is no such user. */
    async getUser(lookup: UserLookup) {
      const key = 'id' in lookup ? String(lookup.id) : `@${encodeURIComponent(lookup.username)}`;
      try {
        return await api(schema.userSchema, `/users/${key}/osu`);
      } catch (error) {
        if (error instanceof OsuApiError && error.status === 404) return null;
        throw error;
      }
    },
    /** The player's top 100 scores in osu! (standard), best first. */
    getBestScores(userId: number) {
      return api(schema.scoreSchema.array(), `/users/${userId}/scores/best?mode=osu&limit=100`);
    },
    /** The player's plays of the last 24 hours in osu! (standard), failed ones too, newest first. */
    getRecentScores(userId: number) {
      return api(
        schema.recentScoreSchema.array(),
        `/users/${userId}/scores/recent?mode=osu&include_fails=1&limit=${PAGE_SIZE}`,
      );
    },
    /** One page (from 0) of the player's most played beatmaps, 100 per page. */
    getMostPlayed(userId: number, page = 0) {
      return api(
        schema.mostPlayedSchema.array(),
        `/users/${userId}/beatmapsets/most_played?limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`,
      );
    },
    /** One page (from 1) of a country's performance ranking; nextPage is null on the last one. */
    async getCountryRanking(country: string, page = 1) {
      const query = new URLSearchParams({ country, 'cursor[page]': String(page) });
      const data = await api(schema.rankingSchema, `/rankings/osu/performance?${query}`);
      return { players: data.ranking, nextPage: data.cursor?.page ?? null };
    },
    /** Up to 50 beatmaps by ID, with their set; the ones osu! no longer has are left out. */
    async getBeatmaps(ids: number[]) {
      const query = new URLSearchParams(ids.map((id) => ['ids[]', String(id)]));
      return (await api(schema.beatmapsSchema, `/beatmaps?${query}`)).beatmaps;
    },
    /** Star rating, aim and speed of a beatmap with the given mods (acronyms, such as DT). */
    async getBeatmapAttributes(beatmapId: number, mods: string[] = []) {
      const path = `/beatmaps/${beatmapId}/attributes`;
      return (await api(schema.attributesSchema, path, { mods, ruleset: 'osu' })).attributes;
    },
  };
}
