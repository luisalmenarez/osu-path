import { type Day, type Range, RANGES, type RankScope } from '@/features/progress/rules';
import { addLocalDays } from '@/lib/dates';
import type { Messages } from '@/lib/i18n/dictionaries';

import { ProgressChart } from './ProgressChart';

/**
 * The pp and the rank of a range, side by side from the desktop, stacked on a phone: two charts,
 * never one with two scales. The realistic goal of "Cercanos y meta" is a dashed line on both
 * (its pp, and its rank when the chart shows the country's).
 */
export function ProgressCharts({
  days,
  range,
  scope,
  today,
  country,
  goal,
  messages: { t, f },
}: {
  days: readonly Day[];
  range: Range;
  scope: RankScope;
  today: string;
  country: string;
  goal: { rank: number; pp: number | null } | null;
  messages: Messages;
}) {
  const span = RANGES[range];
  const from = span === null ? (days[0]?.day ?? today) : addLocalDays(today, -span);
  const series = (pick: (day: Day) => number | null) =>
    days.flatMap((day) => {
      const value = pick(day);
      return value === null ? [] : [{ day: day.day, value }];
    });
  const global = scope === 'global';
  const common = {
    from,
    to: today,
    formatDay: f.day,
  };
  const text = (title: string) => ({
    title,
    empty: t.progress.empty,
    oneDay: t.progress.oneDay,
    explore: t.progress.explore(title),
    table: t.progress.table(title),
    day: t.progress.day,
    goal: t.progress.goal,
  });
  return (
    <div className='grid grid-cols-1 gap-4 min-[1001px]:grid-cols-2'>
      <ProgressChart
        {...common}
        id='pp'
        points={series((day) => day.pp)}
        invert={false}
        goal={goal?.pp ?? null}
        tone='primary'
        text={text(t.progress.ppChart)}
        formatValue={f.pp}
        formatTick={f.integer}
      />
      <ProgressChart
        {...common}
        id='rank'
        points={series((day) => (global ? day.globalRank : day.countryRank))}
        invert
        goal={global ? null : (goal?.rank ?? null)}
        tone='highlight'
        text={text(t.progress.rankChart(global, country))}
        formatValue={f.rank}
        formatTick={f.rank}
      />
    </div>
  );
}
