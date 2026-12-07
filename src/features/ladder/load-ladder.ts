import type { OsuApi } from '@/lib/osu-api/api';
import { loadNearby, nearbyRankingPage, rankAt } from '@/lib/osu-api/nearby';

import { type Anchor, goalSlot } from './rules';

export type LadderInput = {
  userId: number;
  countryCode: string;
  countryRank: number;
  pp: number;
  /** A rank above the player's, already checked (rules.ts, validGoal and defaultGoal). */
  goal: number;
};

/**
 * The players right above in the country, the player's own top and the pp of their goal, from
 * whichever API is passed. The nearby page and tops are the ones "Robar pp" reads, cached a day;
 * the goal costs one more ranking page, also a day, or none when it is on the nearby page.
 */
export async function loadLadder(
  api: OsuApi,
  { userId, countryCode, countryRank, pp, goal }: LadderInput,
) {
  const slot = goalSlot(goal);
  const goalPage =
    slot.page === nearbyRankingPage(countryRank)
      ? null
      : api.getCountryRanking(countryCode, slot.page);
  const [own, nearby, goalRanking] = await Promise.all([
    api.getBestScores(userId),
    loadNearby(api, countryCode, countryRank),
    goalPage,
  ]);
  const ranked = (players: typeof nearby.ranking, page: number) =>
    players.map((entry, index) => ({ entry, rank: rankAt(page, index) }));
  const around = ranked(nearby.ranking, nearby.page);
  const atGoal = goalRanking ? ranked(goalRanking.players, slot.page) : around;
  const goalEntry = atGoal.find(({ rank }) => rank === goal)?.entry;

  const neighbors = nearby.ids.flatMap((id, index) => {
    const found = around.find(({ entry }) => entry.user.id === id);
    // A day-old ranking can still list the player above their fresh rank.
    if (!found || id === userId) return [];
    const { entry, rank } = found;
    return [{ id, username: entry.user.username, rank, pp: entry.pp, scores: nearby.tops[index]! }];
  });
  // Ranks above the player with their pp, and the player last: what the simulator estimates from.
  const known = new Map<number, number>();
  for (const { entry, rank } of [...around, ...atGoal]) {
    if (rank < countryRank && entry.user.id !== userId) known.set(rank, entry.pp);
  }
  const anchors: Anchor[] = [
    ...[...known].map(([rank, anchorPp]) => ({ rank, pp: anchorPp })),
    { rank: countryRank, pp },
  ];
  return {
    status: 'ok' as const,
    neighbors,
    ownScores: own,
    goal: { rank: goal, pp: goalEntry?.pp ?? null },
    anchors,
  };
}
