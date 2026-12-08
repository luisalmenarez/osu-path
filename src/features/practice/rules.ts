import type { OsuScore } from '@/lib/osu-api/client';
import { canonicalMods } from '@/lib/osu-api/mods';

import type { PracticeKey, PracticeMap, PracticeStatus } from './schema';

/*
 * The practice list's statuses (docs/decisions.md, osu!path 033), worked out only from what osu!
 * already says: the player's recent plays and their top. Pure functions.
 */

/** A grade this good, at the top's accuracy, masters a map. */
const MASTERED_GRADES = new Set(['XH', 'X', 'SH', 'S', 'A']);

/** The same map, difficulty and mods: one entry of the list. */
export const practiceKey = (map: PracticeKey) => `${map.beatmapId}:${map.mods}`;

/** A play on a map, as the statuses read it: from the top or from the last 24 hours. */
export type PracticePlay = PracticeKey & {
  grade: string;
  accuracy: number;
  passed: boolean;
  recent: boolean;
};

/** A play of the API as the statuses read it. */
export function toPracticePlay(
  score: Pick<OsuScore, 'accuracy' | 'mods' | 'rank' | 'beatmap'> & { passed?: boolean },
  recent: boolean,
): PracticePlay {
  return {
    beatmapId: score.beatmap.id,
    mods: canonicalMods(score.mods.map((mod) => mod.acronym)).join(''),
    grade: score.passed === false ? 'F' : (score.rank ?? 'F'),
    accuracy: score.accuracy,
    passed: score.passed ?? true,
    recent,
  };
}

/**
 * The status of a map of the list: the one set by hand, if any; else "Dominado" with a pass of A
 * or better at the top's accuracy (from 0 to 1), "Jugando" with any recent try, "Por jugar"
 * otherwise. Only plays with the same difficulty and mods count.
 */
export function practiceStatus(
  map: Pick<PracticeMap, 'beatmapId' | 'mods' | 'status'>,
  plays: readonly PracticePlay[],
  topAccuracy: number,
): PracticeStatus {
  if (map.status) return map.status;
  const onMap = plays.filter((play) => practiceKey(play) === practiceKey(map));
  const masters = (play: PracticePlay) =>
    play.passed && MASTERED_GRADES.has(play.grade) && play.accuracy >= topAccuracy;
  if (onMap.some(masters)) return 'MASTERED';
  if (onMap.some((play) => play.recent)) return 'PLAYING';
  return 'TO_PLAY';
}

const ORDER: Record<PracticeStatus, number> = { PLAYING: 0, TO_PLAY: 1, MASTERED: 2 };

/** The list with its statuses: what is being played first, then what is left, then what is done. */
export function withStatuses<T extends PracticeMap>(
  maps: readonly T[],
  plays: readonly PracticePlay[],
  topAccuracy: number,
) {
  return maps
    .map((map) => ({ ...map, current: practiceStatus(map, plays, topAccuracy) }))
    .sort((a, b) => ORDER[a.current] - ORDER[b.current]);
}

/** A change to the list, the same in the database and in the browser. */
export type PracticeChange =
  | { kind: 'add'; map: PracticeMap }
  | { kind: 'remove'; key: PracticeKey }
  | { kind: 'status'; key: PracticeKey; status: PracticeStatus | null };

/** The list after a change, newest first; adding a map already there only refreshes its data. */
export function applyChange(maps: readonly PracticeMap[], change: PracticeChange): PracticeMap[] {
  if (change.kind === 'add') {
    const old = maps.find((map) => practiceKey(map) === practiceKey(change.map));
    const others = maps.filter((map) => practiceKey(map) !== practiceKey(change.map));
    return [{ ...change.map, status: old?.status ?? change.map.status }, ...others];
  }
  const key = practiceKey(change.key);
  if (change.kind === 'remove') return maps.filter((map) => practiceKey(map) !== key);
  return maps.map((map) => (practiceKey(map) === key ? { ...map, status: change.status } : map));
}
