import { describe, expect, it } from 'vitest';

import type { OsuAttributes } from '@/lib/osu-api/client';
import fixture from '@/lib/osu-api/fixtures/almeisz.json';
import { scoreSchema } from '@/lib/osu-api/schema';
import { SCALES } from '@/lib/skill-scales';

import {
  aimShareTable,
  axisGaps,
  buildProfile,
  MAPS_AIM_SHARE,
  mapsAimShare,
  nextStep,
  type Play,
  radarAxes,
  spanOnScale,
  starEstimator,
  toPlay,
  topSummary,
  weightedPercentile,
} from './rules';

// The snapshot, as the client would read it (src/lib/osu-api/schema.ts).
const SCORES = scoreSchema.array().parse(fixture.scores);

const play = (mods: string[], extra: Partial<Play> = {}): Play => ({
  pp: 100,
  mods,
  bpm: 200,
  length: 90,
  baseStars: 3.5,
  attributes: { stars: 5, aim: 3, speed: 1 },
  ...extra,
});

describe('weightedPercentile', () => {
  it('finds where the cumulative weight reaches the share', () => {
    const values = [3, 1, 2, 4].map((value) => ({ value, weight: 1 }));
    expect([0.25, 0.5, 0.75, 1].map((p) => weightedPercentile(values, p))).toEqual([1, 2, 3, 4]);
    const heavy = [9, 1].map((value) => ({ value, weight: value === 9 ? 3 : 1 }));
    expect(weightedPercentile(heavy, 0.5)).toBe(9);
    expect(weightedPercentile([], 0.5)).toBeNull();
  });
});

describe('buildProfile', () => {
  it('labels the style by the pp-weighted share of plays', () => {
    expect(buildProfile([play(['DT', 'HD']), play(['NC']), play([])]).style).toMatchObject({
      kind: 'dt',
      hd: 1 / (1 + 0.95 + 0.95 ** 2),
    });
    expect(buildProfile([play([]), play(['HR']), play(['DT'])]).style.kind).toBe('nomod');
    expect(buildProfile([play(['DT']), play(['HT']), play([])]).style.kind).toBe('mixed');
  });

  it('speeds up BPM and shortens length with DT or NC, and estimates stars without attributes', () => {
    const profile = buildProfile([play(['DT']), play(['NC'], { attributes: null })]);
    expect(profile.comfort.bpm).toEqual({ low: 300, high: 300 });
    expect(profile.comfort.length).toEqual({ low: 60, high: 60 });
    expect(profile.comfort.stars).toEqual({ low: 5, high: 5 });
    expect(profile.aimShare).toBe(0.75);
  });

  it("estimates stars from the player's own ratio for those mods, or leaves the play out", () => {
    const rated = [
      play(['DT'], { baseStars: 3.5, attributes: { stars: 5, aim: 3, speed: 1 } }),
      play(['DT', 'HD'], { baseStars: 4, attributes: { stars: 6, aim: 3, speed: 1 } }),
    ];
    const starsOf = starEstimator(rated);
    // NC is DT, with DT's own ratio (5 / 3.5); DT+HD has its own (1.5): HD raises stars too.
    expect(starsOf(play(['NC'], { baseStars: 4, attributes: null }))).toBeCloseTo(5.714, 3);
    expect(starsOf(play(['HD', 'DT'], { baseStars: 4, attributes: null }))).toBe(6);
    expect(starsOf(play(['SD'], { baseStars: 4.2, attributes: null }))).toBe(4.2);
    expect(starsOf(play(['HD'], { baseStars: 4.2, attributes: null }))).toBeNull();
    expect(starsOf(rated[0]!)).toBe(5);
  });

  it('computes the real profile of AlmeisZ', () => {
    const attributes: Record<string, OsuAttributes> = fixture.attributes;
    const plays = SCORES.map((score) => {
      const key = `${score.beatmap.id}:${score.mods.map((mod) => mod.acronym).join(',')}`;
      return toPlay(score, attributes[key] ?? null);
    });
    const profile = buildProfile(plays);
    expect(profile.style.kind).toBe('dt');
    expect(profile.style.dt).toBeCloseTo(0.9, 2);
    expect(profile.style.hd).toBeCloseTo(0.773, 3);
    expect(profile.comfort.stars?.low).toBeCloseTo(4.78, 2);
    expect(profile.comfort.stars?.high).toBeCloseTo(5.3, 2);
    expect(profile.comfort.bpm).toEqual({ low: 187.5, high: 198 });
    expect(profile.aimShare).toBeCloseTo(0.61, 2);
    expect(profile.ceiling.bestPp).toBeCloseTo(184.69, 2);
    expect(profile.ceiling.top10Stars).toBeCloseTo(5.09, 2);
    expect(profile.medianLength).toBeCloseTo(56, 0);
    // 61 % of aim against 62,1 % in the maps of 4,78–5,30★: even, so longer maps.
    expect(profile.aimReference).toBe(mapsAimShare(profile.comfort.stars));
    expect(profile.nextStep.key).toBe('stamina');
  });
});

describe('nextStep', () => {
  const RANGE = { low: 4.8, high: 5.3 };

  it('compares the aim share with the maps of the range, by 0.5★ of stars with mods', () => {
    const at = (stars: number) => MAPS_AIM_SHARE.findLast((bucket) => stars >= bucket.from)!.share;
    expect(MAPS_AIM_SHARE[0]?.from).toBe(0);
    expect(mapsAimShare(RANGE)).toBe(at(5.05)); // the middle of the range
    expect(mapsAimShare({ low: 9, high: 10 })).toBe(MAPS_AIM_SHARE.at(-1)!.share);
    expect(mapsAimShare(null)).toBe(MAPS_AIM_SHARE[0]!.share);
  });

  it('builds the table by 0.5★, joining a bucket with too few maps to the next', () => {
    const maps = (stars: number, count: number, aim: number) =>
      Array.from({ length: count }, () => ({ stars, aim, speed: 1 - aim }));
    const table = aimShareTable(
      [...maps(3.2, 2, 0.7), ...maps(4.1, 4, 0.6), ...maps(4.6, 3, 0.62), ...maps(5.7, 1, 0.9)],
      { bucket: 0.5, minMaps: 3 },
    );
    expect(table).toEqual([
      { from: 0, share: 0.6, maps: 6 }, // 3–3.5★ had 2: it joins 4–4.5★, and starts at 0
      { from: 4.5, share: 0.62, maps: 4 }, // 5.5★ had 1: the last joins the one below
    ]);
  });

  it('polishes speed when the aim share is clearly above the maps of the range', () => {
    expect(nextStep(0.66, 0.621, RANGE)).toEqual({
      key: 'speed',
      values: { aim: 0.66, reference: 0.621, stars: RANGE },
    });
    expect(nextStep(0.652, 0.621).key).toBe('speed'); // 3.1 points: past the margin
  });

  it('polishes aim when it is clearly below', () => {
    expect(nextStep(0.58, 0.621, RANGE).key).toBe('aim');
  });

  it('asks for longer maps when the aim share is close', () => {
    expect(nextStep(0.62, 0.621, RANGE).key).toBe('stamina');
    expect(nextStep(0.649, 0.621).key).toBe('stamina'); // 2.8 points: within the margin
    expect(nextStep(null, 0.621)).toEqual({
      key: 'stamina',
      values: { aim: 0.621, reference: 0.621, stars: null },
    });
  });
});

describe('scales of the radar and the range cards', () => {
  it('places a range on its scale, clamped to the track', () => {
    expect(spanOnScale({ low: 4.78, high: 5.3 }, SCALES.stars)).toEqual({
      left: expect.closeTo(0.445, 3),
      width: expect.closeTo(0.13, 3),
    });
    expect(spanOnScale({ low: 100, high: 300 }, SCALES.bpm)).toEqual({ left: 0, width: 1 });
  });

  it('puts aim and speed as their share, accuracy on 90–100 % and BPM and stamina at the middle of their range', () => {
    const axes = radarAxes(
      { aimShare: 0.61, comfort: { bpm: { low: 188, high: 198 }, length: { low: 35, high: 67 } } },
      97.7,
    );
    expect(axes).toEqual({
      aim: 0.61,
      speed: expect.closeTo(0.39, 5),
      accuracy: expect.closeTo(0.77, 5),
      bpm: expect.closeTo((193 - 120) / 140, 5),
      stamina: expect.closeTo(51 / 180, 5),
      bpmValue: 193,
      lengthValue: 51,
    });
    expect(radarAxes({ aimShare: null, comfort: { bpm: null, length: null } }, 85)).toMatchObject({
      aim: 0.5,
      accuracy: 0,
      bpm: 0,
      stamina: 0,
    });
  });
});

describe('topSummary', () => {
  const scores = scoreSchema.array().parse(fixture.scores);

  it("reads another player's style and radar from their top alone", () => {
    const summary = topSummary(scores)!;
    expect(summary.style).toBe('dt');
    expect(summary.accuracy).toBeGreaterThan(90);
    expect(summary.accuracy).toBeLessThan(100);
    for (const value of Object.values(summary.axes)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
    expect(summary.bpm).toBeGreaterThan(SCALES.bpm.min);
  });

  it('weighs accuracy like pp: the best play counts most', () => {
    const [first, second] = scores;
    const summary = topSummary([
      { ...first!, accuracy: 1 },
      { ...second!, accuracy: 0.9 },
    ])!;
    expect(summary.accuracy).toBeCloseTo((100 + 0.95 * 90) / 1.95);
  });

  it('has nothing to say without plays', () => {
    expect(topSummary([])).toBeNull();
  });
});

describe('axisGaps', () => {
  const side = (aim: number, accuracy: number, bpm: number | null, length: number | null) => ({
    axes: radarAxes(
      {
        aimShare: aim,
        comfort: {
          bpm: bpm === null ? null : { low: bpm, high: bpm },
          length: length === null ? null : { low: length, high: length },
        },
      },
      accuracy,
    ),
    accuracy,
  });

  it('gives the first player minus the second, axis by axis, in the radar order', () => {
    expect(axisGaps(side(0.6, 97.7, 230, 70), side(0.64, 98.2, 218.4, 85.4))).toEqual([
      { axis: 'aim', diff: -4 },
      { axis: 'speed', diff: 4 },
      { axis: 'accuracy', diff: -0.5 },
      { axis: 'bpm', diff: 12 },
      { axis: 'stamina', diff: -15 },
    ]);
  });

  it('rounds like the text, so a gap that would read 0 is 0, never -0', () => {
    const gaps = axisGaps(side(0.601, 97.71, 200.2, 60.3), side(0.6, 97.74, 200.4, 60.4));
    expect(gaps.map(({ diff }) => Object.is(diff, -0))).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(gaps.map(({ diff }) => diff)).toEqual([0, 0, 0, 0, 0]);
  });

  it('has no gap for an axis one of them has no data for', () => {
    const gaps = axisGaps(side(0.6, 97, null, 70), side(0.6, 97, 200, null));
    expect(gaps.filter(({ diff }) => diff === null).map(({ axis }) => axis)).toEqual([
      'bpm',
      'stamina',
    ]);
  });
});
