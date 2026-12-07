import 'server-only';

import { logger } from '@/lib/logger';
import { attributesOrNull, inBatches, isUnavailable, osu } from '@/lib/osu-api/server';

import { ATTRIBUTE_PLAYS, buildProfile, MIN_SCORES, toPlay } from './rules';

/** A player's profile by username or ID, with only what the page shows. Public: no session. */
export async function getPlayerProfile(query: string) {
  try {
    const user = await osu.getUser(
      /^\d+$/.test(query) ? { id: Number(query) } : { username: query },
    );
    if (!user) return { status: 'not-found' as const };
    const player = {
      id: user.id,
      username: user.username,
      countryCode: user.country_code,
      avatarUrl: user.avatar_url,
      ...user.statistics,
    };
    const scores = await osu.getBestScores(user.id);
    if (scores.length < MIN_SCORES) return { status: 'few-scores' as const, player };

    const attributes = await inBatches(scores.slice(0, ATTRIBUTE_PLAYS), (score) =>
      attributesOrNull(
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
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable');
    return { status: 'unavailable' as const };
  }
}

export type PlayerProfile = Awaited<ReturnType<typeof getPlayerProfile>>;
