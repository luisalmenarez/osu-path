import 'server-only';

import { logger } from '@/lib/logger';
import { attributesOrNull, inBatches, isUnavailable, osu } from '@/lib/osu-api/server';

import {
  collectCandidates,
  nearbyPlayerIds,
  nearbyRankingPages,
  type PlayerContext,
  ppToBeat,
  shortlist,
  stealList,
  styleList,
} from './rules';

/** A player's most played maps are read up to this many pages of 100. */
const MOST_PLAYED_PAGES = 10;

/** What the page passes from the profile: who the player is and how they play. */
export type ListsInput = Omit<PlayerContext, 'ppToBeat'> & {
  userId: number;
  countryCode: string;
  countryRank: number | null | undefined;
};

/** The sets the player already played: their most played maps, page by page until they run out. */
async function playedSets(userId: number): Promise<Set<number>> {
  const sets = new Set<number>();
  for (let page = 0; page < MOST_PLAYED_PAGES; page += 1) {
    const played = await osu.getMostPlayed(userId, page);
    for (const map of played) sets.add(map.beatmapset.id);
    if (played.length < 100) break;
  }
  return sets;
}

async function nearbyTops(countryCode: string, countryRank: number) {
  const pages = nearbyRankingPages(countryRank);
  const rankings = await Promise.all(pages.map((page) => osu.getCountryRanking(countryCode, page)));
  const userIds = rankings.map((ranking) => ranking.players.map((entry) => entry.user.id));
  const ids = nearbyPlayerIds(
    pages.map((page, index) => ({ page, userIds: userIds[index] ?? [] })),
    countryRank,
  );
  return inBatches(ids, (id) => osu.getCachedBestScores(id));
}

/** "Para tu estilo" and "Robar pp" for a player, with only what the lists show. Public: no session. */
export async function getMapLists({ userId, countryCode, countryRank, ...profile }: ListsInput) {
  if (!countryRank || countryRank <= 1) return { status: 'no-nearby' as const };
  try {
    const [ownTop, played, tops] = await Promise.all([
      osu.getBestScores(userId),
      playedSets(userId),
      nearbyTops(countryCode, countryRank),
    ]);
    for (const score of ownTop) played.add(score.beatmapset.id);
    const player = { ...profile, ppToBeat: ppToBeat(ownTop) };

    const shortlisted = shortlist(collectCandidates(tops, played), player);
    const attributes = await inBatches(shortlisted, (c) => attributesOrNull(c.beatmapId, c.mods));
    const rated = shortlisted.flatMap((candidate, index) => {
      const stars = attributes[index]?.star_rating;
      return stars === undefined ? [] : [{ ...candidate, stars }];
    });
    return {
      status: 'ok' as const,
      nearby: tops.length,
      ppToBeat: player.ppToBeat,
      style: styleList(rated, player),
      steal: stealList(rated, player),
    };
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable for the map lists');
    return { status: 'unavailable' as const };
  }
}

export type MapLists = Awaited<ReturnType<typeof getMapLists>>;
