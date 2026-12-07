import 'server-only';

import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { createOsuClient, OsuApiError } from '@/lib/osu-api/client';
import { mockFetch } from '@/lib/osu-api/mock-fetch';

import { ATTRIBUTE_PLAYS, buildProfile, MIN_SCORES, toPlay } from './rules';

const DAY_SECONDS = 86_400;
const TIMEOUT_MS = 10_000;
const PARALLEL_CALLS = 5;

/** The attributes of a beatmap with its mods stay a day in Next's fetch cache; nothing else is cached. */
const cachedFetch: typeof fetch = (input, init) =>
  fetch(input, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    ...(String(input).endsWith('/attributes')
      ? { cache: 'force-cache', next: { revalidate: DAY_SECONDS } }
      : { cache: 'no-store' }),
  });

// One client per server instance, so its token serves every request until it expires.
const osu = createOsuClient({
  clientId: env.OSU_CLIENT_ID,
  clientSecret: env.OSU_CLIENT_SECRET,
  fetch: env.OSU_API_MOCK ? mockFetch : cachedFetch,
});

/** Runs `task` over `items`, `size` at a time. */
async function inBatches<T, R>(items: T[], size: number, task: (item: T) => Promise<R>) {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += size) {
    results.push(...(await Promise.all(items.slice(start, start + size).map(task))));
  }
  return results;
}

const isUnavailable = (error: unknown): error is Error =>
  error instanceof OsuApiError ||
  (error instanceof Error && ['TimeoutError', 'AbortError', 'TypeError'].includes(error.name));

/** A player's profile by username or ID, with only what the page shows. Public: no session. */
export async function getPlayerProfile(query: string) {
  try {
    const user = await osu.getUser(
      /^\d+$/.test(query) ? { id: Number(query) } : { username: query },
    );
    if (!user) return { status: 'not-found' as const };
    const player = {
      username: user.username,
      countryCode: user.country_code,
      avatarUrl: user.avatar_url,
      ...user.statistics,
    };
    const scores = await osu.getBestScores(user.id);
    if (scores.length < MIN_SCORES) return { status: 'few-scores' as const, player };

    const attributes = await inBatches(scores.slice(0, ATTRIBUTE_PLAYS), PARALLEL_CALLS, (score) =>
      osu
        .getBeatmapAttributes(
          score.beatmap.id,
          score.mods.map((mod) => mod.acronym),
        )
        .catch((error: unknown) => {
          if (error instanceof OsuApiError && error.status === 404) return null; // a map without them
          throw error;
        }),
    );
    const ranked = scores.map((score, index) => ({
      score,
      play: toPlay(score, attributes[index] ?? null),
    }));
    const topPlays = ranked.slice(0, 5).map(({ score, play }) => ({
      id: score.id,
      map: `${score.beatmapset.artist} - ${score.beatmapset.title}`,
      version: score.beatmap.version,
      mods: play.mods,
      stars: play.attributes?.stars ?? score.beatmap.difficulty_rating,
      pp: score.pp,
    }));
    const profile = buildProfile(ranked.map(({ play }) => play));
    return { status: 'ok' as const, player, profile, topPlays };
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable');
    return { status: 'unavailable' as const };
  }
}

export type PlayerProfile = Awaited<ReturnType<typeof getPlayerProfile>>;
