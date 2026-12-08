import { describe, expect, it } from 'vitest';

import {
  applyChange,
  practiceKey,
  type PracticePlay,
  practiceStatus,
  toPracticePlay,
  withStatuses,
} from './rules';
import type { PracticeMap } from './schema';

const MAP: PracticeMap = {
  beatmapId: 1,
  setId: 10,
  mods: 'DT',
  title: 'Map',
  artist: 'Artist',
  version: 'Insane',
  status: null,
};
const play = (over: Partial<PracticePlay> = {}): PracticePlay => ({
  beatmapId: 1,
  mods: 'DT',
  grade: 'A',
  accuracy: 0.98,
  passed: true,
  recent: false,
  ...over,
});
const TOP_ACCURACY = 0.97;

describe('practiceStatus', () => {
  it('is "Por jugar" with no play on that difficulty and mods', () => {
    expect(practiceStatus(MAP, [], TOP_ACCURACY)).toBe('TO_PLAY');
    expect(practiceStatus(MAP, [play({ mods: '', recent: true })], TOP_ACCURACY)).toBe('TO_PLAY');
    expect(practiceStatus(MAP, [play({ beatmapId: 2, recent: true })], TOP_ACCURACY)).toBe(
      'TO_PLAY',
    );
  });

  it('is "Jugando" with a recent try, failed or not, that doesn\'t master it', () => {
    const fail = play({ recent: true, passed: false, grade: 'F', accuracy: 0.9 });
    expect(practiceStatus(MAP, [fail], TOP_ACCURACY)).toBe('PLAYING');
    const low = play({ recent: true, accuracy: 0.95 });
    expect(practiceStatus(MAP, [low], TOP_ACCURACY)).toBe('PLAYING');
    // A top play below the bar, with no recent try: still to play.
    expect(practiceStatus(MAP, [play({ accuracy: 0.95 })], TOP_ACCURACY)).toBe('TO_PLAY');
  });

  it('is "Dominado" with an A or better at the top accuracy, from the top or a recent pass', () => {
    expect(practiceStatus(MAP, [play()], TOP_ACCURACY)).toBe('MASTERED');
    expect(practiceStatus(MAP, [play({ recent: true, grade: 'SH' })], TOP_ACCURACY)).toBe(
      'MASTERED',
    );
    expect(practiceStatus(MAP, [play({ grade: 'B', recent: true })], TOP_ACCURACY)).toBe('PLAYING');
    // Exactly the top's accuracy is enough.
    expect(practiceStatus(MAP, [play({ accuracy: 0.97 })], TOP_ACCURACY)).toBe('MASTERED');
  });

  it('keeps the status set by hand', () => {
    expect(practiceStatus({ ...MAP, status: 'TO_PLAY' }, [play()], TOP_ACCURACY)).toBe('TO_PLAY');
    expect(practiceStatus({ ...MAP, status: 'MASTERED' }, [], TOP_ACCURACY)).toBe('MASTERED');
  });
});

describe('the list', () => {
  it('reads a play of the API with canonical mods, and a fail as F', () => {
    const score = {
      accuracy: 0.9,
      mods: [{ acronym: 'NC' }, { acronym: 'CL' }, { acronym: 'HD' }],
      rank: 'A' as const,
      beatmap: { id: 5, version: 'X', difficulty_rating: 4, bpm: 180, total_length: 60 },
    };
    expect(toPracticePlay(score, false)).toMatchObject({ mods: 'DTHD', grade: 'A', passed: true });
    expect(toPracticePlay({ ...score, passed: false }, true)).toMatchObject({
      grade: 'F',
      passed: false,
      recent: true,
    });
    expect(practiceKey({ beatmapId: 5, mods: 'DTHD' })).toBe('5:DTHD');
  });

  it('puts what is being played first, then what is left, then what is done', () => {
    const maps = [
      { ...MAP, beatmapId: 1 },
      { ...MAP, beatmapId: 2 },
      { ...MAP, beatmapId: 3 },
    ];
    const plays = [play({ beatmapId: 1 }), play({ beatmapId: 3, recent: true, accuracy: 0.9 })];
    expect(withStatuses(maps, plays, TOP_ACCURACY).map((m) => [m.beatmapId, m.current])).toEqual([
      [3, 'PLAYING'],
      [2, 'TO_PLAY'],
      [1, 'MASTERED'],
    ]);
  });
});

describe('applyChange', () => {
  const other = { ...MAP, beatmapId: 2 };
  it('adds at the top, once per difficulty and mods, keeping a status set by hand', () => {
    const list = applyChange([other], { kind: 'add', map: MAP });
    expect(list.map(practiceKey)).toEqual(['1:DT', '2:DT']);
    const set = applyChange(list, { kind: 'status', key: MAP, status: 'MASTERED' });
    const again = applyChange(set, { kind: 'add', map: { ...MAP, title: 'New title' } });
    expect(again).toHaveLength(2);
    expect(again[0]).toMatchObject({ title: 'New title', status: 'MASTERED' });
    expect(applyChange(again, { kind: 'add', map: { ...MAP, mods: '' } })).toHaveLength(3);
  });
  it('removes one map and sets a status back to automatic', () => {
    const list = [{ ...MAP, status: 'PLAYING' as const }, other];
    expect(applyChange(list, { kind: 'remove', key: MAP })).toEqual([other]);
    expect(applyChange(list, { kind: 'status', key: MAP, status: null })[0]!.status).toBeNull();
  });
});
