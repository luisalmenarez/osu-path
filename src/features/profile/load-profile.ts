import { attributesOrNull, inBatches, type OsuApi } from '@/lib/osu-api/api';

import { ATTRIBUTE_PLAYS, buildProfile, MIN_SCORES, toPlay } from './rules';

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
}
