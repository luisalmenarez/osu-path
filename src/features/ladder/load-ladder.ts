import type { OsuApi } from '@/lib/osu-api/api';
import { loadNearby, nearbyRankingPage, rankAt } from '@/lib/osu-api/nearby';

import {
  type Anchor,
  defaultGoal,
  goalSlot,
  nextRankingPage,
  REALISTIC_READS,
  realisticRank,
  realisticTarget,
} from './rules';

export type LadderInput = {
  userId: number;
  countryCode: string;
  countryRank: number;
  pp: number;
  /** A rank above the player's, already checked (rules.ts, validGoal), or the realistic one. */
  goal: number | 'realistic';
};

type RankingPlayers = Awaited<ReturnType<OsuApi['getCountryRanking']>>['players'];

/**
 * The players right above in the country, the player's own top and the pp of their goal, from
 * whichever API is passed. The nearby page and tops are the ones "Robar pp" reads, cached a day.
 * A chosen goal costs one more ranking page, or none when it is on the nearby page; the realistic
 * one, up to REALISTIC_READS pages to find its rank (osu!path 022). Every page is kept a day.
 */
export async function loadLadder(
  api: OsuApi,
  { userId, countryCode, countryRank, pp, goal }: LadderInput,
) {
  const chosen = goal === 'realistic' ? null : goalSlot(goal).page;
  const goalPage =
    chosen === null || chosen === nearbyRankingPage(countryRank)
      ? null
      : api.getCountryRanking(countryCode, chosen);
  const [own, nearby, goalRanking] = await Promise.all([
    api.getBestScores(userId),
    loadNearby(api, countryCode, countryRank),
    goalPage,
  ]);
  const pages = new Map<number, RankingPlayers>([[nearby.page, nearby.ranking]]);
  if (chosen !== null && goalRanking) pages.set(chosen, goalRanking.players);
  const read = async (page: number) => {
    if (!pages.has(page)) pages.set(page, (await api.getCountryRanking(countryCode, page)).players);
  };

  // Ranks above the player with their pp, and the player last: what the goal and the simulator
  // estimate from. A day-old ranking can still list the player above their fresh rank.
  const anchorsNow = (): Anchor[] => [
    ...[...pages].flatMap(([page, players]) =>
      players
        .map((entry, index) => ({ id: entry.user.id, rank: rankAt(page, index), pp: entry.pp }))
        .filter(({ id, rank }) => rank < countryRank && id !== userId)
        .map(({ rank, pp: anchorPp }) => ({ rank, pp: anchorPp })),
    ),
    { rank: countryRank, pp },
  ];
  const pps = own.map((score) => score.pp ?? 0);

  let rank: number;
  let kind: 'chosen' | 'realistic' | 'fallback' = 'chosen';
  if (goal === 'realistic') {
    const target = realisticTarget(pps, pp);
    for (let reads = 0; reads < REALISTIC_READS; reads += 1) {
      const next = nextRankingPage(target, anchorsNow(), countryRank, new Set(pages.keys()));
      if (next === null) break;
      await read(next);
    }
    const reached = realisticRank(target, anchorsNow(), countryRank);
    // Even three plays like the best pass no one: the next round rank, one page more.
    kind = reached === null ? 'fallback' : 'realistic';
    rank = reached ?? defaultGoal(countryRank)!;
    await read(goalSlot(rank).page);
  } else {
    rank = goal;
  }
  const anchors = anchorsNow();

  const around = nearby.ranking.map((entry, index) => ({
    entry,
    rank: rankAt(nearby.page, index),
  }));
  const neighbors = nearby.ids.flatMap((id, index) => {
    const found = around.find(({ entry }) => entry.user.id === id);
    if (!found || id === userId) return [];
    const { entry, rank: neighborRank } = found;
    return [
      {
        id,
        username: entry.user.username,
        rank: neighborRank,
        pp: entry.pp,
        scores: nearby.tops[index]!,
      },
    ];
  });
  return {
    status: 'ok' as const,
    neighbors,
    ownScores: own,
    goal: { rank, kind, pp: anchors.find((anchor) => anchor.rank === rank)?.pp ?? null },
    anchors,
  };
}
