import type { ReplayReason } from '@/lib/i18n/messages';
import type { OsuRecentScore, OsuScore } from '@/lib/osu-api/client';
import { canonicalMods } from '@/lib/osu-api/mods';
import { weightedPp } from '@/lib/pp';

/*
 * The player's last 24 hours (docs/decisions.md, osu!path 030): the session's summary and the maps
 * "Para repetir". Pure functions over the API's recent plays and the player's top.
 */

/** A pass with at most this many misses is clean enough that only its accuracy is missing. */
export const REPLAY_MAX_MISSES = 2;
/** A fail that got through this share of the map's objects counts as "near the end". */
export const NEAR_END = 0.75;
/**
 * How the pp of a play follows its accuracy: pp × (target / accuracy)^7. A fit to osu!'s formula
 * at 3–5★ (aim about linear, speed about ^3, the accuracy part ^24 on circles); it errs low past
 * 96 %, so "unos X pp" doesn't promise too much.
 */
export const PP_ACCURACY_EXPONENT = 7;
/** Maps "Para repetir" shows at most. */
export const REPLAY_SHOWN = 5;
/** Plays the total weighs: a top of 100. */
const TOP_SIZE = 100;

/** How far a play got: the share of the map's hit objects it judged; 1 for a pass. */
export function progress(score: OsuRecentScore): number {
  if (score.passed) return 1;
  const { great, ok, meh, miss } = score.statistics;
  const total = score.maximum_statistics.great;
  return total > 0 ? Math.min(1, (great + ok + meh + miss) / total) : 0;
}

/**
 * Whether the play is in the top: it is there by ID, or (the top is cached longer than the recent
 * plays) a ranked pass worth more than the player's play on that map, or than the top's last one.
 */
export function inTop(score: OsuRecentScore, top: readonly OsuScore[]): boolean {
  if (top.some((best) => best.id === score.id)) return true;
  if (!score.passed || score.pp == null) return false;
  const onMap = top.find((best) => best.beatmap.id === score.beatmap.id);
  if (onMap) return score.pp > (onMap.pp ?? 0);
  return top.length < TOP_SIZE || score.pp > Math.min(...top.map((best) => best.pp ?? 0));
}

/** The pp a play would be worth at `target` accuracy (both from 0 to 1), with its misses. */
export const ppAtAccuracy = (pp: number, accuracy: number, target: number) =>
  pp * (target / accuracy) ** PP_ACCURACY_EXPONENT;

/**
 * What the total would gain with a play worth `pp` on `beatmapId`, one play per map like osu!.
 * `current` is the pp the player already has there that the top may not show yet (it is cached
 * longer than the recent plays).
 */
export function totalGain(top: readonly OsuScore[], beatmapId: number, pp: number, current = 0) {
  const others = top.filter((best) => best.beatmap.id !== beatmapId).map((best) => best.pp ?? 0);
  const onMap = Math.max(
    current,
    ...top.filter((best) => best.beatmap.id === beatmapId).map((best) => best.pp ?? 0),
  );
  return weightedPp([...others, Math.max(onMap, pp)]) - weightedPp([...others, onMap]);
}

/** A recent play as its row shows it. */
export function toRecentPlay(score: OsuRecentScore, top: readonly OsuScore[]) {
  return {
    id: score.id,
    beatmapId: score.beatmap.id,
    setId: score.beatmapset.id,
    title: score.beatmapset.title,
    artist: score.beatmapset.artist,
    version: score.beatmap.version,
    mods: score.mods.map((mod) => mod.acronym).filter((mod) => mod !== 'CL'),
    accuracy: score.accuracy,
    grade: score.passed ? score.rank : ('F' as const),
    passed: score.passed,
    misses: score.statistics.miss,
    combo: score.max_combo,
    pp: score.pp,
    endedAt: score.ended_at,
    progress: progress(score),
    inTop: inTop(score, top),
  };
}

export type RecentPlay = ReturnType<typeof toRecentPlay>;

/** The session in numbers: plays, passes, the best pp and how many entered the top. */
export function sessionSummary(plays: readonly RecentPlay[]) {
  const pps = plays.flatMap((play) => (play.pp == null ? [] : [play.pp]));
  return {
    plays: plays.length,
    passes: plays.filter((play) => play.passed).length,
    bestPp: pps.length > 0 ? Math.max(...pps) : null,
    intoTop: plays.filter((play) => play.inTop).length,
  };
}

/**
 * "Para repetir": the maps of the last 24 hours (one per map and mods) passed with at most 2
 * misses but below the top's accuracy, or failed near the end and never passed. A map already
 * passed at the top's accuracy is left out. The ones that would add the most pp first, then the
 * fails that got the furthest. `topAccuracy` from 0 to 1.
 */
export function worthReplaying(
  scores: readonly OsuRecentScore[],
  top: readonly OsuScore[],
  topAccuracy: number,
) {
  const byMap = new Map<string, OsuRecentScore[]>();
  for (const score of scores) {
    const key = `${score.beatmap.id}:${canonicalMods(score.mods.map((mod) => mod.acronym)).join('')}`;
    byMap.set(key, [...(byMap.get(key) ?? []), score]);
  }
  const found: { score: OsuRecentScore; reason: ReplayReason; order: number }[] = [];
  for (const tries of byMap.values()) {
    const passes = tries.filter((score) => score.passed);
    if (passes.some((score) => score.accuracy >= topAccuracy)) continue;
    const clean = passes
      .filter((score) => score.statistics.miss <= REPLAY_MAX_MISSES)
      .sort((a, b) => b.accuracy - a.accuracy)[0];
    if (clean) {
      const pp = clean.pp == null ? null : ppAtAccuracy(clean.pp, clean.accuracy, topAccuracy);
      const gain = pp == null ? null : totalGain(top, clean.beatmap.id, pp, clean.pp ?? 0);
      const values = {
        misses: clean.statistics.miss,
        accuracy: clean.accuracy,
        target: topAccuracy,
        current: pp == null ? null : clean.pp,
        pp,
      };
      found.push({ score: clean, reason: { key: 'accuracy', values }, order: 1 + (gain ?? 0) });
      continue;
    }
    if (passes.length > 0) continue;
    const furthest = tries.toSorted((a, b) => progress(b) - progress(a))[0]!;
    if (progress(furthest) < NEAR_END) continue;
    const reason = { key: 'nearEnd' as const, values: { progress: progress(furthest) } };
    found.push({ score: furthest, reason, order: progress(furthest) });
  }
  return found
    .sort((a, b) => b.order - a.order)
    .slice(0, REPLAY_SHOWN)
    .map(({ score, reason }) => ({ play: toRecentPlay(score, top), reason }));
}

export type ReplayMap = ReturnType<typeof worthReplaying>[number];
