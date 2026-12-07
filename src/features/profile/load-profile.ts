import { catalogEntries } from '@/lib/map-catalog-entries';
import { attributesOrNull, inBatches, type OsuApi } from '@/lib/osu-api/api';

import {
  ATTRIBUTE_PLAYS,
  buildProfile,
  MIN_SCORES,
  starEstimator,
  TOP_PLAYS_SHOWN,
  toPlay,
} from './rules';

/**
 * A player's profile by username or ID, from whichever API is passed: the cached one in the app
 * (profile-data.ts), the plain client in scripts. Only what the page and the lists use.
 */
export async function loadProfile(api: OsuApi, query: string) {
  const user = await api.getUser(/^\d+$/.test(query) ? { id: Number(query) } : { username: query });
  if (!user) return { status: 'not-found' as const };
  const player = {
    id: user.id,
    username: user.username,
    countryCode: user.country_code,
    avatarUrl: user.avatar_url,
    ...user.statistics,
  };
  const scores = await api.getBestScores(user.id);
  if (scores.length < MIN_SCORES) return { status: 'few-scores' as const, player };

  const attributes = await inBatches(scores.slice(0, ATTRIBUTE_PLAYS), (score) =>
    attributesOrNull(
      api,
      score.beatmap.id,
      score.mods.map((mod) => mod.acronym),
    ),
  );
  const ranked = scores.map((score, index) => ({
    score,
    play: toPlay(score, attributes[index] ?? null),
  }));
  // Past the plays with attributes, the stars are estimated, like the profile's (osu!path 011).
  const starsOf = starEstimator(ranked.map(({ play }) => play));
  const topPlays = ranked.slice(0, TOP_PLAYS_SHOWN).map(({ score, play }, index) => ({
    id: score.id,
    beatmapId: score.beatmap.id,
    setId: score.beatmapset.id,
    title: score.beatmapset.title,
    artist: score.beatmapset.artist,
    version: score.beatmap.version,
    mods: play.mods.filter((mod) => mod !== 'CL'),
    accuracy: score.accuracy,
    grade: score.rank ?? null,
    endedAt: score.ended_at,
    stars: starsOf(play) ?? score.beatmap.difficulty_rating,
    // Without mods: the comparison's map list rates them (recommendations/rules.ts, rivalList).
    bpm: score.beatmap.bpm,
    length: score.beatmap.total_length,
    starsEstimated: !play.attributes,
    pp: score.pp,
    // The API's weight; 0.95^position if a snapshot left it out.
    weight: score.weight ?? {
      percentage: 100 * 0.95 ** index,
      pp: (score.pp ?? 0) * 0.95 ** index,
    },
  }));
  const profile = buildProfile(ranked.map(({ play }) => play));
  // The plays with attributes, for the map catalog (osu!path 019).
  const measured = catalogEntries(
    scores.flatMap((score, index) => {
      const found = attributes[index];
      return found ? [{ score, player: user, attributes: found }] : [];
    }),
  );
  // When it was read: the rows say how long ago each play was from here.
  return { status: 'ok' as const, player, profile, topPlays, measured, readAt: Date.now() };
}
