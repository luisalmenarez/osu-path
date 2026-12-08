import { describe, expect, it } from 'vitest';

import fixture from '@/lib/osu-api/fixtures/almeisz.json';
import { weightedPp } from '@/lib/pp';

import {
  defaultGoal,
  estimateRank,
  goalChoices,
  goalSlot,
  isMilestone,
  nextRankingPage,
  outOfReach,
  playsLike,
  ppForGain,
  ppGain,
  ppMissing,
  realisticRank,
  realisticTarget,
  validGoal,
} from './rules';

const TOP = fixture.scores.map((score) => score.pp ?? 0);

describe('goal', () => {
  it('defaults to the next round rank above the player', () => {
    expect(defaultGoal(971)).toBe(500);
    expect(defaultGoal(500)).toBe(250);
    expect(defaultGoal(501)).toBe(500);
    expect(defaultGoal(30_000)).toBe(10_000);
    expect(defaultGoal(11)).toBe(10);
    expect(defaultGoal(2)).toBe(1);
  });

  it('has no goal for the country #1 or a player without rank', () => {
    expect(defaultGoal(1)).toBeNull();
    expect(defaultGoal(null)).toBeNull();
    expect(defaultGoal(undefined)).toBeNull();
  });

  it('offers the closest round ranks above', () => {
    expect(goalChoices(971)).toEqual([500, 250, 100, 50]);
    expect(goalChoices(20)).toEqual([10, 1]);
    expect(goalChoices(1)).toEqual([]);
  });

  it('takes a goal only above the player and within the readable ranking', () => {
    expect(validGoal(960, 971)).toBe(960);
    expect(validGoal(971, 971)).toBeNull();
    expect(validGoal(0, 971)).toBeNull();
    expect(validGoal(10_001, 20_000)).toBeNull();
    expect(validGoal(undefined, 971)).toBeNull();
  });

  it("finds a rank's page and place on it", () => {
    expect(goalSlot(500)).toEqual({ page: 10, index: 49 });
    expect(goalSlot(501)).toEqual({ page: 11, index: 0 });
    expect(goalSlot(1)).toEqual({ page: 1, index: 0 });
  });

  it('counts what is missing, never below zero', () => {
    expect(ppMissing(3136.96, 3600)).toBe(463.04);
    expect(ppMissing(3700, 3600)).toBe(0);
  });
});

describe('simulator', () => {
  it('weighs each play by 0.95 to the power of its position', () => {
    expect(weightedPp([100, 200])).toBeCloseTo(200 + 95);
    expect(weightedPp([])).toBe(0);
  });

  it('matches the weights osu! gives the top', () => {
    const fromApi = fixture.scores.reduce((sum, s) => sum + (s.weight?.pp ?? 0), 0);
    expect(weightedPp(TOP)).toBeCloseTo(fromApi, 1);
  });

  it('only weighs the best 100: a new play pushes the last one out', () => {
    const full = Array<number>(100).fill(100);
    expect(ppGain(full, [100])).toBeCloseTo(0);
    // 200 at #1, and the other 99 slide one place down: the 100th, worth 100, is out.
    expect(ppGain(full, [200])).toBeCloseTo(100);
  });

  it('gains less than the play is worth, and nothing below the top', () => {
    const gain = ppGain(TOP, [150]);
    expect(gain).toBeGreaterThan(0);
    expect(gain).toBeLessThan(150);
    expect(ppGain(TOP, [1])).toBeCloseTo(0, 0);
    expect(ppGain(TOP, [300])).toBeGreaterThan(ppGain(TOP, [200]));
  });

  it('finds the play that reaches a gain, with one play and with three', () => {
    const one = ppForGain(TOP, 50);
    expect(ppGain(TOP, [one])).toBeGreaterThanOrEqual(50);
    expect(ppGain(TOP, [one - 1])).toBeLessThan(50);
    const three = ppForGain(TOP, 50, 3);
    expect(three).toBeLessThan(one);
    expect(ppGain(TOP, [three, three, three])).toBeGreaterThanOrEqual(50);
    expect(ppGain(TOP, [three - 1, three - 1, three - 1])).toBeLessThan(50);
  });

  it('needs no play for nothing, and works on a short top', () => {
    expect(ppForGain(TOP, 0)).toBe(0);
    expect(ppForGain([], 100)).toBe(100);
  });
});

describe('estimated rank', () => {
  const anchors = [
    { rank: 500, pp: 4000 },
    { rank: 956, pp: 3200 },
    { rank: 957, pp: 3190 },
    { rank: 971, pp: 3136 },
  ];

  it('lands right below the last rank it passes', () => {
    expect(estimateRank(3195, anchors)).toEqual({ rank: 957, above: false });
  });

  it('interpolates between ranks that are far apart', () => {
    expect(estimateRank(3150, anchors)).toEqual({ rank: 968, above: false }); // 957–971
    expect(estimateRank(3137, anchors)).toEqual({ rank: 971, above: false });
    expect(estimateRank(3600, anchors)).toEqual({ rank: 728, above: false });
  });

  it('past the best known rank, says it is that one or better', () => {
    expect(estimateRank(4100, anchors)).toEqual({ rank: 500, above: true });
    expect(estimateRank(9000, [{ rank: 1, pp: 8000 }])).toEqual({ rank: 1, above: false });
  });

  it('has no estimate without ranks', () => {
    expect(estimateRank(3000, [])).toBeNull();
  });
});

describe('realistic goal', () => {
  // A ladder of 3,000 ranks, 1 pp apart: rank r has 6000 - r pp.
  const ppAt = (rank: number) => 6000 - rank;
  const page = (n: number) =>
    Array.from({ length: 50 }, (_, i) => (n - 1) * 50 + i + 1).map((rank) => ({
      rank,
      pp: ppAt(rank),
    }));
  const player = { rank: 971, pp: 5029.5 };

  it('aims at what three plays like the best add', () => {
    expect(realisticTarget(TOP, 3000)).toBeCloseTo(3000 + ppGain(TOP, [TOP[0]!, TOP[0]!, TOP[0]!]));
    expect(realisticTarget([], 100)).toBe(100);
  });

  it('takes the best known rank it passes, never the player or below', () => {
    const anchors = [...page(20), player];
    expect(realisticRank(5045.5, anchors, 971)).toBe(955);
    expect(realisticRank(5030.5, anchors, 971)).toBe(970);
    expect(realisticRank(5029.9, anchors, 971)).toBeNull();
  });

  it('reads pages until the rank is pinned: interpolating, or extrapolating above what it knows', () => {
    const read = new Set([20]);
    const anchors = [...page(20).filter((a) => a.rank < 971), player];
    // Above page 20: extrapolate with its slope (1 pp per rank) to rank 831, page 17.
    expect(nextRankingPage(5169.5, anchors, 971, read)).toBe(17);
    const more = [...anchors, ...page(17)];
    expect(nextRankingPage(5169.5, more, 971, new Set([20, 17]))).toBeNull(); // 831 < 830's pp
    // Between pages 17 and 20, the interpolation lands on 18.
    expect(nextRankingPage(5100.5, more, 971, new Set([20, 17]))).toBe(18);
  });

  it('stops when it passes no one, or when it reaches #1', () => {
    const anchors = [...page(20).filter((a) => a.rank < 971), player];
    expect(nextRankingPage(5029.6 - 1, anchors, 971, new Set([20]))).toBeNull();
    expect(nextRankingPage(99_999, [...page(1), player], 971, new Set([1]))).toBeNull();
  });
});

describe('the way to the goal', () => {
  it('hides a single play worth more than twice the best', () => {
    expect(outOfReach(371, 185)).toBe(true);
    expect(outOfReach(370, 185)).toBe(false);
  });

  it('counts the plays like the best that reach a gain', () => {
    const best = TOP[0]!;
    const count = playsLike(TOP, 100, best)!;
    expect(ppGain(TOP, Array<number>(count).fill(best))).toBeGreaterThanOrEqual(100);
    expect(ppGain(TOP, Array<number>(count - 1).fill(best))).toBeLessThan(100);
    expect(playsLike(TOP, 0, best)).toBe(0);
    expect(playsLike(TOP, 1_000_000, best)).toBeNull();
  });

  it('knows the round ranks', () => {
    expect(isMilestone(500)).toBe(true);
    expect(isMilestone(942)).toBe(false);
  });
});
