import { type createOsuClient, OsuApiError } from './client';

/*
 * What the features read from osu!, whoever provides it: the app passes the cached API of
 * server.ts, and the Bun scripts the plain client (plainApi). Nothing here needs Next.js.
 */

type Client = ReturnType<typeof createOsuClient>;

export type OsuApi = Pick<
  Client,
  | 'getUser'
  | 'getBestScores'
  | 'getRecentScores'
  | 'getMostPlayed'
  | 'getCountryRanking'
  | 'getBeatmapAttributes'
> & {
  /** Another player's top: the app keeps it a day, a script asks every time. */
  getNearbyBestScores: Client['getBestScores'];
};

export const plainApi = (client: Client): OsuApi => ({
  ...client,
  getNearbyBestScores: client.getBestScores,
});

const PARALLEL_CALLS = 5;

/** Runs `task` over `items`, a few at a time, so a cold page doesn't flood the API. */
export async function inBatches<T, R>(items: T[], task: (item: T) => Promise<R>) {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += PARALLEL_CALLS) {
    results.push(...(await Promise.all(items.slice(start, start + PARALLEL_CALLS).map(task))));
  }
  return results;
}

/** Attributes, or null for a beatmap the API has none for (404). */
export function attributesOrNull(api: OsuApi, beatmapId: number, mods: string[]) {
  return api.getBeatmapAttributes(beatmapId, mods).catch((error: unknown) => {
    if (error instanceof OsuApiError && error.status === 404) return null;
    throw error;
  });
}

/** An error that means "osu! didn't answer": the loaders show a state for it instead of failing. */
export const isUnavailable = (error: unknown): error is Error =>
  error instanceof OsuApiError ||
  (error instanceof Error && ['TimeoutError', 'AbortError', 'TypeError'].includes(error.name));
