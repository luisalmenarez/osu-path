import { describe, expect, it } from 'vitest';

import type { OsuAttributes } from '@/lib/osu-api/client';
import fixture from '@/lib/osu-api/fixtures/almeisz.json';

import { buildProfile, type Play, toPlay, weightedPercentile } from './rules';

const play = (mods: string[], extra: Partial<Play> = {}): Play => ({
  pp: 100,
  mods,
  bpm: 200,
  length: 90,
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

  it('speeds up BPM and shortens length with DT or NC, and skips plays without attributes', () => {
    const profile = buildProfile([play(['DT']), play(['NC'], { attributes: null })]);
    expect(profile.comfort.bpm).toEqual({ low: 300, high: 300 });
    expect(profile.comfort.length).toEqual({ low: 60, high: 60 });
    expect(profile.comfort.stars).toEqual({ low: 5, high: 5 });
    expect(profile.aimShare).toBe(0.75);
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
  });
});
