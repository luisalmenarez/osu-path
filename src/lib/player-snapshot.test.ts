import { describe, expect, it, vi } from 'vitest';

import { loadSnapshot, rankHistoryDays, snapshotOf } from './player-snapshot';

const STATS = {
  pp: 3142.33,
  global_rank: 290_221,
  country_rank: 969,
  hit_accuracy: 97.6982,
  play_count: 6942,
};
const USER = { id: 7, username: 'p', country_code: 'CO', avatar_url: 'a', statistics: STATS };
const SCORE = { pp: 212.4, beatmap: { id: 99 } };

describe('snapshotOf', () => {
  it("keeps the player's stats and their best play", () => {
    expect(snapshotOf(7, STATS, { pp: 212.4, beatmapId: 99 })).toEqual({
      userId: 7,
      pp: 3142.33,
      globalRank: 290_221,
      countryRank: 969,
      accuracy: 97.6982,
      playCount: 6942,
      bestPp: 212.4,
      bestBeatmapId: 99,
    });
  });

  it('leaves out what osu! did not give: no rank, no play count, no top', () => {
    const stats = { pp: 0, global_rank: null, country_rank: undefined, hit_accuracy: 0 };
    expect(snapshotOf(7, stats, undefined)).toMatchObject({
      globalRank: null,
      countryRank: null,
      playCount: null,
      bestPp: null,
      bestBeatmapId: null,
    });
  });
});

describe('loadSnapshot', () => {
  it('costs two calls per player: the user and their top', async () => {
    const api = {
      getUser: vi.fn(async () => USER),
      getBestScores: vi.fn(async () => [SCORE] as never),
    };
    expect(await loadSnapshot(api, 7)).toMatchObject({ userId: 7, bestPp: 212.4 });
    expect(api.getUser).toHaveBeenCalledExactlyOnceWith({ id: 7 });
    expect(api.getBestScores).toHaveBeenCalledExactlyOnceWith(7);
  });

  it('is null, after one call, for a player osu! no longer has', async () => {
    const api = { getUser: vi.fn(async () => null), getBestScores: vi.fn() };
    expect(await loadSnapshot(api, 7)).toBeNull();
    expect(api.getBestScores).not.toHaveBeenCalled();
  });
});

describe('rankHistoryDays', () => {
  it("dates each rank back from today's, which it leaves out", () => {
    expect(rankHistoryDays([300, 290, 280, 270], '2026-03-01')).toEqual([
      { day: '2026-02-26', globalRank: 300 },
      { day: '2026-02-27', globalRank: 290 },
      { day: '2026-02-28', globalRank: 280 },
    ]);
  });

  it('is empty without a history or with only today', () => {
    expect(rankHistoryDays([], '2026-03-01')).toEqual([]);
    expect(rankHistoryDays([5], '2026-03-01')).toEqual([]);
  });
});
