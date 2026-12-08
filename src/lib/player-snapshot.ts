import { addLocalDays } from '@/lib/dates';
import type { OsuApi } from '@/lib/osu-api/api';
import type { OsuScore, OsuUser } from '@/lib/osu-api/client';

/*
 * A player's snapshot of the day (docs/decisions.md, osu!path 031): what the profile already reads
 * from osu!, in the shape of a player_snapshots row. Without Next, so scripts measure it too.
 */

export type Snapshot = {
  userId: number;
  pp: number;
  globalRank: number | null;
  countryRank: number | null;
  accuracy: number;
  playCount: number | null;
  bestPp: number | null;
  bestBeatmapId: number | null;
};

type Stats = Pick<
  OsuUser['statistics'],
  'pp' | 'global_rank' | 'country_rank' | 'hit_accuracy' | 'play_count'
>;

/** The row of a player's stats and their best play (the top's first, if any). */
export function snapshotOf(
  userId: number,
  stats: Stats,
  best: { pp: number | null; beatmapId: number } | undefined,
): Snapshot {
  return {
    userId,
    pp: stats.pp,
    globalRank: stats.global_rank ?? null,
    countryRank: stats.country_rank ?? null,
    accuracy: stats.hit_accuracy,
    playCount: stats.play_count ?? null,
    bestPp: best?.pp ?? null,
    bestBeatmapId: best?.beatmapId ?? null,
  };
}

const bestOf = (scores: OsuScore[]) =>
  scores[0] && { pp: scores[0].pp, beatmapId: scores[0].beatmap.id };

/**
 * A tracked player's snapshot, for the cron: two calls, the user and their top (the same two a
 * profile visit makes, cached 15 minutes in the app). Null if osu! no longer has them.
 */
export async function loadSnapshot(api: Pick<OsuApi, 'getUser' | 'getBestScores'>, id: number) {
  const user = await api.getUser({ id });
  if (!user) return null;
  return snapshotOf(user.id, user.statistics, bestOf(await api.getBestScores(user.id)));
}

/**
 * osu!'s rank_history as days before `today` (YYYY-MM-DD), for the history's seed: one global
 * rank a day, oldest first, the last one being today's. Today is left out: the day's real
 * snapshot, with every stat, comes from a visit or the cron.
 */
export function rankHistoryDays(ranks: readonly number[], today: string) {
  return ranks.slice(0, -1).map((globalRank, index) => ({
    day: addLocalDays(today, index - (ranks.length - 1)),
    globalRank,
  }));
}
