import { inBatches, type OsuApi } from './api';

/*
 * The players right above someone in their country ranking, and their tops: what "Robar pp" reads
 * (osu!path 006) and what the nearby page shows. Both read them here, with the same arguments, so
 * they share one cache entry per call.
 */

/** Players right above the player in their country ranking whose tops are read, one call each. */
export const NEARBY_PLAYERS = 15;
/** Players per page of the API's country ranking. */
export const RANKING_PAGE_SIZE = 50;

/** The country rank of the entry at `index` (from 0) of ranking page `page` (from 1). */
export const rankAt = (page: number, index: number) => (page - 1) * RANKING_PAGE_SIZE + index + 1;

/**
 * The one ranking page to read: the one holding the player right above, if it holds `count`
 * players above `countryRank`; otherwise the page before, whose last `count` are a few ranks
 * further up (fewer than `count`). One call instead of two.
 */
export function nearbyRankingPage(countryRank: number, count = NEARBY_PLAYERS): number {
  const page = Math.max(1, Math.ceil((countryRank - 1) / RANKING_PAGE_SIZE));
  const above = countryRank - 1 - (page - 1) * RANKING_PAGE_SIZE;
  return above >= count || page === 1 ? page : page - 1;
}

/** From that page (its user IDs in ranking order), the `count` closest above `countryRank`. */
export function nearbyPlayerIds(
  page: number,
  userIds: number[],
  countryRank: number,
  count = NEARBY_PLAYERS,
): number[] {
  return userIds
    .map((id, index) => ({ id, rank: rankAt(page, index) }))
    .filter(({ rank }) => rank < countryRank)
    .slice(-count)
    .map(({ id }) => id);
}

/** The ranking page around the player and the tops of the closest above: 1 + NEARBY_PLAYERS calls. */
export async function loadNearby(api: OsuApi, countryCode: string, countryRank: number) {
  const page = nearbyRankingPage(countryRank);
  const ranking = await api.getCountryRanking(countryCode, page);
  const ids = nearbyPlayerIds(
    page,
    ranking.players.map((entry) => entry.user.id),
    countryRank,
  );
  const tops = await inBatches(ids, (id) => api.getNearbyBestScores(id));
  return { page, ranking: ranking.players, ids, tops };
}
