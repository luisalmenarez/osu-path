import { describe, expect, it } from 'vitest';

import {
  bestDay,
  change,
  type Day,
  inRange,
  liveDay,
  placesOf,
  rankScope,
  risingStreak,
  withToday,
} from './rules';

const TODAY = '2026-12-08';

/** Consecutive days up to `last`, one per pp given (null: a seeded day, global rank only). */
function days(pps: (number | null)[], last = TODAY, rank = 1000): Day[] {
  return pps.map((pp, index) => {
    const offset = pps.length - 1 - index;
    const day = new Date(Date.parse(last) - offset * 86_400_000).toISOString().slice(0, 10);
    return {
      day,
      pp,
      globalRank: 290_000 - index * 10,
      countryRank: pp === null ? null : rank - index,
    };
  });
}

describe('withToday', () => {
  const live: Day = { day: TODAY, pp: 3150, globalRank: 289_000, countryRank: 960 };

  it("adds today's live reading when no snapshot of today is stored yet", () => {
    const history = days([3100, 3120], '2026-12-07');
    expect(withToday(history, live).map((d) => d.day)).toEqual(['2026-12-06', '2026-12-07', TODAY]);
  });

  it("keeps today's stored snapshot: the first of the day wins", () => {
    const history = days([3100, 3120]);
    expect(withToday(history, live).at(-1)?.pp).toBe(3120);
  });

  it('starts the history with today alone', () => {
    expect(withToday([], live)).toEqual([live]);
  });
});

describe('change', () => {
  it('counts pp gained and places climbed from the first to the last day of the window', () => {
    // 10 days: pp from 3000 to 3090; country rank from #1000 to #991.
    const history = days([3000, 3010, 3020, 3030, 3040, 3050, 3060, 3070, 3080, 3090]);
    expect(change(history, 7, TODAY)).toEqual({ pp: 70, countryRank: 7, globalRank: 70 });
    expect(change(history, 30, TODAY)).toEqual({ pp: 90, countryRank: 9, globalRank: 90 });
  });

  it('is negative for a rank that fell, and null for a stat with fewer than two days', () => {
    const history: Day[] = [
      { day: '2026-12-01', pp: null, globalRank: 280_000, countryRank: null },
      { day: TODAY, pp: 3100, globalRank: 280_500, countryRank: 969 },
    ];
    expect(change(history, 7, TODAY)).toEqual({ pp: null, countryRank: null, globalRank: -500 });
  });

  it('leaves out days before the window and is all null with a single day', () => {
    const history = days([1000, 3000, 3005], TODAY);
    expect(change(history, 1, TODAY).pp).toBe(5);
    expect(change(days([3000]), 7, TODAY)).toEqual({
      pp: null,
      countryRank: null,
      globalRank: null,
    });
  });

  it('says the places in the country when known, worldwide otherwise', () => {
    expect(placesOf({ pp: 1, countryRank: 3, globalRank: 40 })).toEqual({
      scope: 'country',
      places: 3,
    });
    expect(placesOf({ pp: null, countryRank: null, globalRank: -40 })).toEqual({
      scope: 'global',
      places: -40,
    });
    expect(placesOf({ pp: null, countryRank: null, globalRank: null })).toBeNull();
  });
});

describe('bestDay', () => {
  it('is the day that gained the most pp over the day before', () => {
    expect(bestDay(days([3000, 3010, 3045, 3050]))).toEqual({ day: '2026-12-07', pp: 35 });
  });

  it("doesn't count a gap in the history as one day", () => {
    const history: Day[] = [
      { day: '2026-12-01', pp: 3000, globalRank: null, countryRank: null },
      { day: '2026-12-05', pp: 3100, globalRank: null, countryRank: null },
      { day: '2026-12-06', pp: 3110, globalRank: null, countryRank: null },
    ];
    expect(bestDay(history)).toEqual({ day: '2026-12-06', pp: 10 });
  });

  it('is null without a day that gained pp, or without pp at all', () => {
    expect(bestDay(days([3000, 3000, 2990]))).toBeNull();
    expect(bestDay(days([null, null, null]))).toBeNull();
    expect(bestDay([])).toBeNull();
  });
});

describe('risingStreak', () => {
  it('counts the days in a row, up to the last, with more pp than the day before', () => {
    expect(risingStreak(days([3000, 2990, 3000, 3010, 3020]), TODAY)).toBe(3);
  });

  it('breaks on a day without pp gained', () => {
    expect(risingStreak(days([3000, 3010, 3010]), TODAY)).toBe(0);
  });

  it('still counts when the last day is yesterday, and is zero when older', () => {
    expect(risingStreak(days([3000, 3010], '2026-12-07'), TODAY)).toBe(1);
    expect(risingStreak(days([3000, 3010], '2026-12-06'), TODAY)).toBe(0);
  });

  it('is zero with a single day, an empty history or only seeded days', () => {
    expect(risingStreak(days([3000]), TODAY)).toBe(0);
    expect(risingStreak([], TODAY)).toBe(0);
    expect(risingStreak(days([null, null]), TODAY)).toBe(0);
  });
});

describe('inRange', () => {
  const history = days(Array<number>(40).fill(3000));

  it('keeps the last 7 or 30 days and today, or all of them', () => {
    expect(inRange(history, '7d', TODAY)).toHaveLength(8);
    expect(inRange(history, '30d', TODAY)).toHaveLength(31);
    expect(inRange(history, 'todo', TODAY)).toHaveLength(40);
  });
});

describe('rankScope', () => {
  it('is the one asked for', () => {
    expect(rankScope(days([3000, 3010]), 'global')).toBe('global');
  });

  it("is the country's, unless only the global rank has two days (a seeded history)", () => {
    expect(rankScope(days([3000, 3010]), undefined)).toBe('country');
    expect(rankScope(days([null, null, 3000]), undefined)).toBe('global');
    expect(rankScope(days([3000]), undefined)).toBe('country');
  });
});

describe('liveDay', () => {
  it("is today's reading from osu!'s statistics, without a rank osu! didn't give", () => {
    expect(liveDay(TODAY, { pp: 3142.33, global_rank: 290_221 })).toEqual({
      day: TODAY,
      pp: 3142.33,
      globalRank: 290_221,
      countryRank: null,
    });
  });
});
