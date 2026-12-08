import { describe, expect, it } from 'vitest';

import type { OsuRecentScore, OsuScore } from '@/lib/osu-api/client';
import fixture from '@/lib/osu-api/fixtures/almeisz.json';
import recent from '@/lib/osu-api/fixtures/almeisz-recent.json';
import { recentScoreSchema, scoreSchema } from '@/lib/osu-api/schema';
import { weightedPp } from '@/lib/pp';

import {
  inTop,
  ppAtAccuracy,
  progress,
  sessionSummary,
  toRecentPlay,
  totalGain,
  worthReplaying,
} from './recent';

const TOP = scoreSchema.array().parse(fixture.scores);
const RECENT = recentScoreSchema.array().parse(recent.scores);
const TOP_ACCURACY = fixture.user.statistics.hit_accuracy / 100;

let nextId = 1;
/** A recent play on beatmap `map`: a DT pass at 95 % with 0 misses unless told otherwise. */
function play(map: number, over: Partial<OsuRecentScore> = {}): OsuRecentScore {
  return {
    id: nextId++,
    pp: 100,
    accuracy: 0.95,
    mods: [{ acronym: 'DT' }],
    ended_at: '2026-12-08T20:00:00Z',
    rank: 'A',
    passed: true,
    max_combo: 300,
    statistics: { great: 280, ok: 20, meh: 0, miss: 0 },
    maximum_statistics: { great: 300 },
    beatmap: { id: map, version: 'Insane', difficulty_rating: 4, bpm: 180, total_length: 90 },
    beatmapset: { id: map * 10, artist: 'Artist', title: `Map ${map}` },
    ...over,
  };
}
const fail = (map: number, judged: number, over: Partial<OsuRecentScore> = {}) =>
  play(map, {
    passed: false,
    rank: 'F',
    pp: null,
    statistics: { great: judged - 5, ok: 0, meh: 0, miss: 5 },
    ...over,
  });
const best = (map: number, pp: number): OsuScore => ({
  ...play(map, { pp }),
  weight: null,
});

describe('progress', () => {
  it('is the share of the hit objects judged before the fail, and 1 for a pass', () => {
    expect(progress(fail(1, 240))).toBeCloseTo(0.8);
    expect(progress(play(1))).toBe(1);
    expect(progress(fail(1, 0, { maximum_statistics: { great: 0 } }))).toBe(0);
  });
});

describe('inTop', () => {
  const top = [best(1, 200), best(2, 150)];
  it('finds the play by ID, or a ranked pass that beats the one on its map', () => {
    expect(inTop(play(9, { id: top[0]!.id }), top)).toBe(true);
    expect(inTop(play(2, { pp: 160 }), top)).toBe(true);
    expect(inTop(play(2, { pp: 140 }), top)).toBe(false);
  });
  it('lets a new map in while the top has room, and past its last play once full', () => {
    expect(inTop(play(3, { pp: 10 }), top)).toBe(true);
    const full = Array.from({ length: 100 }, (_, i) => best(100 + i, 100 + i));
    expect(inTop(play(3, { pp: 99 }), full)).toBe(false);
    expect(inTop(play(3, { pp: 101 }), full)).toBe(true);
  });
  it('never counts a fail or an unranked pass', () => {
    expect(inTop(fail(3, 100), [])).toBe(false);
    expect(inTop(play(3, { pp: null }), [])).toBe(false);
  });
});

describe('pp at another accuracy', () => {
  it('grows with accuracy and stays put at the same one', () => {
    expect(ppAtAccuracy(100, 0.95, 0.95)).toBe(100);
    expect(ppAtAccuracy(100, 0.94, 0.977)).toBeCloseTo(131, 0);
  });
  it('gains what the weighted total gains, one play per map', () => {
    const top = [best(1, 200), best(2, 100)];
    // Map 2 goes from 100 to 150: the second play, weighed 0.95.
    expect(totalGain(top, 2, 150)).toBeCloseTo(50 * 0.95);
    // Worse than the one there: nothing.
    expect(totalGain(top, 2, 90)).toBe(0);
    // A new map adds itself where it falls.
    expect(totalGain(top, 3, 150)).toBeCloseTo(
      weightedPp([200, 150, 100]) - weightedPp([200, 100]),
    );
    // A play the cached top doesn't have yet counts as already there.
    expect(totalGain(top, 3, 150, 120)).toBeCloseTo(
      weightedPp([200, 150, 100]) - weightedPp([200, 120, 100]),
    );
  });
});

describe('worthReplaying', () => {
  it('keeps clean passes below the top accuracy, the most pp first', () => {
    const found = worthReplaying(
      [play(1, { accuracy: 0.96, pp: 80 }), play(2, { accuracy: 0.9, pp: 120 })],
      [],
      0.98,
    );
    expect(found.map((m) => m.play.beatmapId)).toEqual([2, 1]);
    expect(found[0]!.reason).toMatchObject({
      key: 'accuracy',
      values: { misses: 0, target: 0.98 },
    });
  });
  it('leaves out passes with more than 2 misses and maps already passed at the top accuracy', () => {
    const many = { statistics: { great: 280, ok: 17, meh: 0, miss: 3 } };
    const found = worthReplaying(
      [play(1, many), play(2, { accuracy: 0.9 }), play(2, { accuracy: 0.99 })],
      [],
      0.98,
    );
    expect(found).toEqual([]);
  });
  it('keeps one entry per map and mods: the most accurate clean pass', () => {
    const found = worthReplaying(
      [play(1, { accuracy: 0.92 }), play(1, { accuracy: 0.95 }), play(1, { mods: [] })],
      [],
      0.98,
    );
    expect(found).toHaveLength(2);
    expect(found[0]!.reason.values).toMatchObject({ accuracy: 0.95 });
  });
  it('says nothing about pp on an unranked map', () => {
    const [found] = worthReplaying([play(1, { pp: null })], [], 0.98);
    expect(found!.reason).toMatchObject({ values: { current: null, pp: null } });
  });
  it('adds fails near the end of maps never passed, after the passes', () => {
    const found = worthReplaying(
      [
        fail(1, 240),
        fail(1, 100),
        fail(2, 150),
        fail(3, 290, { id: 77 }),
        play(3, { accuracy: 0.9 }),
      ],
      [],
      0.98,
    );
    expect(found.map((m) => [m.play.beatmapId, m.reason.key])).toEqual([
      [3, 'accuracy'],
      [1, 'nearEnd'],
    ]);
    expect(found[1]!.reason.values).toMatchObject({ progress: 0.8 });
    expect(found[1]!.play.grade).toBe('F');
  });
  it('finds two maps in the AlmeisZ snapshot: Six Seven and Pretty Little Psycho', () => {
    const found = worthReplaying(RECENT, TOP, TOP_ACCURACY);
    expect(found.map((m) => m.play.title)).toEqual([
      'Six Seven',
      'Pretty Little Psycho (Nightcore & Cut Ver.)',
    ]);
    const [sixSeven] = found;
    expect(sixSeven!.reason).toMatchObject({ key: 'accuracy', values: { misses: 0 } });
    if (sixSeven!.reason.key !== 'accuracy') throw new Error('accuracy expected');
    const { current, pp } = sixSeven!.reason.values;
    expect(pp! - current!).toBeGreaterThan(1);
  });
});

describe('sessionSummary', () => {
  it('counts plays, passes, the best pp and the plays that entered the top', () => {
    const plays = RECENT.map((score) => toRecentPlay(score, TOP));
    expect(sessionSummary(plays)).toEqual({ plays: 20, passes: 6, bestPp: 104.758, intoTop: 2 });
    expect(sessionSummary([])).toEqual({ plays: 0, passes: 0, bestPp: null, intoTop: 0 });
  });
});
