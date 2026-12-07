import { catalogEntries, catalogKey } from '@/lib/map-catalog-entries';
import { attributesOrNull, inBatches, type OsuApi } from '@/lib/osu-api/api';

import {
  collectCandidates,
  nearbyPlayerIds,
  nearbyRankingPage,
  type PlayerContext,
  polishList,
  ppToBeat,
  rivalList,
  type RivalPlay,
  shortlist,
  stealList,
  styleList,
} from './rules';

/** A player's most played maps are read up to this many pages of 100. */
const MOST_PLAYED_PAGES = 10;

/** What the lists need besides the API: who the player is (from their profile) and how they play. */
export type ListsInput = Omit<PlayerContext, 'ppToBeat'> & {
  userId: number;
  countryCode: string;
  countryRank: number | null | undefined;
};

/** The lists' input from a player and their profile, as the profile loader returns them. */
export function listsInput(
  player: { id: number; countryCode: string; country_rank?: number | null },
  profile: {
    style: { kind: PlayerContext['style']; dt: number; noSpeed: number };
    comfort: PlayerContext['comfort'];
    medianLength: number | null;
    aimShare: number | null;
    aimReference: number;
    nextStep: { key: PlayerContext['skill'] };
    ceiling: { top10Stars: number | null };
  },
): ListsInput {
  return {
    userId: player.id,
    countryCode: player.countryCode,
    countryRank: player.country_rank,
    style: profile.style.kind,
    styleShares: { dt: profile.style.dt, noSpeed: profile.style.noSpeed },
    comfort: profile.comfort,
    medianLength: profile.medianLength,
    aimShare: profile.aimShare,
    aimReference: profile.aimReference,
    skill: profile.nextStep.key,
    ceilingStars: profile.ceiling.top10Stars,
  };
}

/** The sets the player already played: their most played maps, page by page until they run out. */
async function playedSets(api: OsuApi, userId: number): Promise<Set<number>> {
  const sets = new Set<number>();
  for (let page = 0; page < MOST_PLAYED_PAGES; page += 1) {
    const played = await api.getMostPlayed(userId, page);
    for (const map of played) sets.add(map.beatmapset.id);
    if (played.length < 100) break;
  }
  return sets;
}

/** The tops of the players right above, each with who they are (the catalog names them). */
async function nearbyTops(api: OsuApi, countryCode: string, countryRank: number) {
  const page = nearbyRankingPage(countryRank);
  const ranking = await api.getCountryRanking(countryCode, page);
  const users = ranking.players.map((entry) => entry.user);
  const ids = nearbyPlayerIds(
    page,
    users.map((user) => user.id),
    countryRank,
  );
  return inBatches(ids, async (id) => ({
    player: users.find((user) => user.id === id)!,
    scores: await api.getNearbyBestScores(id),
  }));
}

/**
 * "Para tu estilo", "Para pulir" and "Robar pp" from whichever API is passed: the cached one in the
 * app (recommendations-data.ts), the plain client in scripts/download-maps.ts.
 */
export async function loadMapLists(
  api: OsuApi,
  { userId, countryCode, countryRank, ...profile }: ListsInput,
) {
  if (!countryRank || countryRank <= 1) return { status: 'no-nearby' as const };
  const [ownTop, played, tops] = await Promise.all([
    api.getBestScores(userId),
    playedSets(api, userId),
    nearbyTops(api, countryCode, countryRank),
  ]);
  for (const score of ownTop) played.add(score.beatmapset.id);
  const player = { ...profile, ppToBeat: ppToBeat(ownTop) };

  const shortlisted = shortlist(
    collectCandidates(
      tops.map((top) => top.scores),
      played,
    ),
    player,
  );
  const attributes = await inBatches(shortlisted, (c) =>
    attributesOrNull(api, c.beatmapId, c.mods),
  );
  const rated = shortlisted.flatMap((candidate, index) => {
    const found = attributes[index];
    if (!found) return [];
    const { star_rating: stars, aim_difficulty: aim, speed_difficulty: speed } = found;
    return [{ ...candidate, stars, aim, speed }];
  });
  // Every nearby top that has a measured map, for the map catalog (osu!path 019).
  const measuredBy = new Map(
    shortlisted.flatMap((c, index) => {
      const found = attributes[index];
      return found ? [[c.key, found] as const] : [];
    }),
  );
  const measured = catalogEntries(
    tops.flatMap(({ player, scores }) =>
      scores.flatMap((score) => {
        const found = measuredBy.get(
          catalogKey(
            score.beatmap.id,
            score.mods.map((mod) => mod.acronym),
          ),
        );
        return found ? [{ score, player, attributes: found }] : [];
      }),
    ),
  );
  return {
    status: 'ok' as const,
    measured,
    nearby: tops.length,
    ppToBeat: player.ppToBeat,
    style: styleList(rated, player),
    polish: polishList(rated, player),
    steal: stealList(rated, player),
  };
}

/**
 * The maps of another player's top (their profile's plays) that the player hasn't played, by how
 * well they fit the player's ranges: only the player's most played maps are read on top of the
 * two profiles (docs/decisions.md, osu!path 018).
 */
export async function loadRivalMaps(
  api: OsuApi,
  { userId, comfort }: Pick<ListsInput, 'userId' | 'comfort'>,
  plays: RivalPlay[],
) {
  const [ownTop, played] = await Promise.all([api.getBestScores(userId), playedSets(api, userId)]);
  for (const score of ownTop) played.add(score.beatmapset.id);
  return { status: 'ok' as const, maps: rivalList(plays, played, comfort) };
}

export type MapListsResult = Awaited<ReturnType<typeof loadMapLists>>;
/** The list of each name in the command (`--list estilo|pulir|robar`). */
export const LIST_KEYS = {
  estilo: 'style',
  pulir: 'polish',
  robar: 'steal',
  // The English names, which the English page copies (rules.ts, LIST_ALIASES).
  style: 'style',
  polish: 'polish',
  steal: 'steal',
} as const;
