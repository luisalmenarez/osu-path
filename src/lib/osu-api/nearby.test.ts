import { describe, expect, it } from 'vitest';

import { nearbyPlayerIds, nearbyRankingPage, rankAt } from './nearby';

describe('nearby players', () => {
  it('reads one ranking page: the one right above, or the one before when it holds too few', () => {
    expect(nearbyRankingPage(971)).toBe(20); // 951–970 are above: 20 ≥ 15
    expect(nearbyRankingPage(960)).toBe(19); // only 951–959 above on page 20
    expect(nearbyRankingPage(951)).toBe(19); // 951 opens page 20: all above are on 19
    expect(nearbyRankingPage(8)).toBe(1);
    expect(nearbyRankingPage(2)).toBe(1);
  });

  it('keeps the closest players above, at most 15', () => {
    const page = (n: number) => Array.from({ length: 50 }, (_, i) => (n - 1) * 50 + i + 1);
    const ranks = (from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, i) => from + i);
    expect(nearbyPlayerIds(20, page(20), 971)).toEqual(ranks(956, 970));
    expect(nearbyPlayerIds(19, page(19), 960)).toEqual(ranks(936, 950));
    expect(nearbyPlayerIds(1, page(1), 4)).toEqual([1, 2, 3]);
  });

  it('numbers the entries of a page from its first rank', () => {
    expect(rankAt(1, 0)).toBe(1);
    expect(rankAt(20, 20)).toBe(971);
  });
});
