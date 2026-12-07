import { describe, expect, it } from 'vitest';

import type { OsuAttributes } from '@/lib/osu-api/client';
import fixture from '@/lib/osu-api/fixtures/almeisz.json';

import {
  buildProfile,
  nextStep,
  type Play,
  radarAxes,
  SCALES,
  spanOnScale,
  starEstimator,
  toPlay,
  weightedPercentile,
} from './rules';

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
      label: 'Jugador de DT',
      hd: 1 / (1 + 0.95 + 0.95 ** 2),
    });
    expect(buildProfile([play([]), play(['HR']), play(['DT'])]).style.label).toBe('Jugador nomod');
    expect(buildProfile([play(['DT']), play(['HT']), play([])]).style.label).toBe('Mixto');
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
    // DT's ratios are 1.43 and 1.5: their median, 1.46, times the base stars.
    expect(starsOf(play(['NC'], { baseStars: 4, attributes: null }))).toBeCloseTo(5.857, 3);
    expect(starsOf(play(['HD'], { baseStars: 4.2, attributes: null }))).toBe(4.2);
    expect(starsOf(play(['HR'], { baseStars: 4.2, attributes: null }))).toBeNull();
    expect(starsOf(rated[0]!)).toBe(5);
  });

  it('computes the real profile of AlmeisZ', () => {
    const attributes: Record<string, OsuAttributes> = fixture.attributes;
    const plays = fixture.scores.map((score) => {
      const key = `${score.beatmap.id}:${score.mods.map((mod) => mod.acronym).join(',')}`;
      return toPlay(score, attributes[key] ?? null);
    });
    const profile = buildProfile(plays);
    expect(profile.style.label).toBe('Jugador de DT');
    expect(profile.style.dt).toBeCloseTo(0.9, 2);
    expect(profile.style.hd).toBeCloseTo(0.773, 3);
    expect(profile.comfort.stars?.low).toBeCloseTo(4.78, 2);
    expect(profile.comfort.stars?.high).toBeCloseTo(5.3, 2);
    expect(profile.comfort.bpm).toEqual({ low: 187.5, high: 198 });
    expect(profile.aimShare).toBeCloseTo(0.61, 2);
    expect(profile.ceiling.bestPp).toBeCloseTo(184.69, 2);
    expect(profile.ceiling.top10Stars).toBeCloseTo(5.09, 2);
    expect(profile.medianLength).toBeCloseTo(56, 0);
    expect(profile.nextStep.skill).toBe('speed');
  });
});

describe('nextStep', () => {
  it('polishes speed when aim leads by 10 points or more, aim the other way, stamina if even', () => {
    expect(nextStep(0.61)).toEqual({
      skill: 'speed',
      title: 'Sube tu speed',
      reason:
        'Tu aim (61\u00a0%) le saca 22 puntos a tu speed (39\u00a0%): los mapas que piden más speed te dan el siguiente salto.',
    });
    expect(nextStep(0.55).skill).toBe('speed'); // exactly 10 points
    expect(nextStep(0.54).skill).toBe('stamina');
    expect(nextStep(0.4)).toMatchObject({ skill: 'aim', title: 'Sube tu aim' });
    expect(nextStep(0.5)).toMatchObject({ skill: 'stamina', title: 'Aguanta mapas más largos' });
    expect(nextStep(null).skill).toBe('stamina');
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
