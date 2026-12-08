import { addLocalDays, localDaysBetween } from '@/lib/dates';

/*
 * A player's progress from their daily snapshots (docs/decisions.md, osu!path 031). Days are
 * YYYY-MM-DD in APP_TIMEZONE, oldest first, one per day; a stat osu! didn't give that day is
 * null (the seeded days only know the global rank).
 */

export type Day = {
  day: string;
  pp: number | null;
  globalRank: number | null;
  countryRank: number | null;
};

export const RANGES = { '7d': 7, '30d': 30, todo: null } as const;
export type Range = keyof typeof RANGES;
export type RankScope = 'country' | 'global';

/** Today's reading from the profile just read (osu!'s statistics). */
export const liveDay = (
  today: string,
  stats: { pp: number; global_rank?: number | null; country_rank?: number | null },
): Day => ({
  day: today,
  pp: stats.pp,
  globalRank: stats.global_rank ?? null,
  countryRank: stats.country_rank ?? null,
});

/** The history with today's live reading last, when no snapshot of today is stored yet. */
export function withToday(history: readonly Day[], live: Day): Day[] {
  if (history.at(-1)?.day === live.day) return [...history];
  return [...history.filter((day) => day.day < live.day), live];
}

/** The last `days` days before today, and today. */
function since(history: readonly Day[], days: number, today: string): Day[] {
  const from = addLocalDays(today, -days);
  return history.filter((day) => day.day >= from && day.day <= today);
}

/** The days of a range: the last 7 or 30 days and today, or all of them. */
export function inRange(history: readonly Day[], range: Range, today: string): Day[] {
  const days = RANGES[range];
  return days === null ? [...history] : since(history, days, today);
}

/** The first and last known value of a stat in `days`; null with fewer than two. */
function firstToLast(days: readonly Day[], pick: (day: Day) => number | null) {
  const known = days.map(pick).filter((value) => value !== null);
  return known.length < 2 ? null : { first: known[0]!, last: known.at(-1)! };
}

/**
 * What changed over the last `days` days: pp gained, and places climbed (positive is better: a
 * rank going from #980 to #969 is +11). Null for a stat with fewer than two readings.
 */
export function change(history: readonly Day[], days: number, today: string) {
  const window = since(history, days, today);
  const gain = (pick: (day: Day) => number | null, sign: 1 | -1) => {
    const span = firstToLast(window, pick);
    return span && sign * (span.last - span.first);
  };
  return {
    pp: gain((day) => day.pp, 1),
    countryRank: gain((day) => day.countryRank, -1),
    globalRank: gain((day) => day.globalRank, -1),
  };
}

export type Change = ReturnType<typeof change>;

/** The places a change counts: in the country when known, worldwide otherwise; null with neither. */
export function placesOf(gained: Change): { scope: RankScope; places: number } | null {
  if (gained.countryRank !== null) return { scope: 'country', places: gained.countryRank };
  if (gained.globalRank !== null) return { scope: 'global', places: gained.globalRank };
  return null;
}

/** Each day that follows the day before with pp on both: its pp gained over it. */
function dailyGains(history: readonly Day[]) {
  return history.flatMap((day, index) => {
    const before = history[index - 1];
    if (!before || before.pp === null || day.pp === null) return [];
    if (localDaysBetween(before.day, day.day) !== 1) return [];
    return [{ day: day.day, pp: day.pp - before.pp }];
  });
}

/**
 * The day with the most pp gained over the day before (the latest, on a tie); null without a day
 * that gained. A gap in the history doesn't count: its gain could be from several days.
 */
export function bestDay(history: readonly Day[]): { day: string; pp: number } | null {
  let best: { day: string; pp: number } | null = null;
  for (const gain of dailyGains(history)) {
    if (gain.pp > 0 && (!best || gain.pp >= best.pp)) best = gain;
  }
  return best;
}

/**
 * Days in a row, up to the last one, with more pp than the day before. Zero when the last day is
 * older than yesterday: the streak broke when the history stopped.
 */
export function risingStreak(history: readonly Day[], today: string): number {
  const last = history.at(-1);
  if (!last || localDaysBetween(last.day, today) > 1) return 0;
  const gains = dailyGains(history);
  let streak = 0;
  let expected = last.day;
  for (const gain of gains.toReversed()) {
    if (gain.day !== expected || gain.pp <= 0) break;
    streak += 1;
    expected = addLocalDays(expected, -1);
  }
  return streak;
}

/**
 * The rank the chart shows: the one asked for, or the country's unless it has fewer than two
 * days in the range and the global rank has them (the seeded days only know the global one).
 */
export function rankScope(days: readonly Day[], asked: RankScope | undefined): RankScope {
  if (asked) return asked;
  const count = (pick: (day: Day) => number | null) => days.filter((d) => pick(d) !== null).length;
  return count((d) => d.countryRank) < 2 && count((d) => d.globalRank) >= 2 ? 'global' : 'country';
}
