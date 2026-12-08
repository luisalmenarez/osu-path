import { chartOf, type Point } from '@/features/progress/chart';
import { cn } from '@/lib/utils';

import { ChartReadout } from './ChartReadout';

/** A chart's texts, already in the page's language. */
export type ChartText = {
  title: string;
  empty: string;
  oneDay: string;
  explore: string;
  table: string;
  day: string;
  goal: string;
};

/** Up to this many days, each one gets a dot; past it the line alone reads better. */
const DOTS_UP_TO = 31;

/**
 * One measure over time, drawn in SVG with the site's tokens: pp, or a rank upside down (#1 on
 * top). The plot stretches to its box; the labels are HTML over it, so they never stretch. The
 * goal is a dashed line. A table under it has every day for screen readers (osu!path 031).
 */
export function ProgressChart({
  id,
  points,
  from,
  to,
  invert,
  goal,
  tone,
  text,
  formatValue,
  formatTick,
  formatDay,
}: {
  /** Unique on the page: it names the SVG gradient. */
  id: string;
  points: Point[];
  from: string;
  to: string;
  invert: boolean;
  goal: number | null;
  tone: 'primary' | 'highlight';
  text: ChartText;
  formatValue: (value: number) => string;
  formatTick: (value: number) => string;
  formatDay: (day: string) => string;
}) {
  const latest = points.at(-1);
  const stroke = tone === 'primary' ? 'var(--primary)' : 'var(--highlight)';
  const chart = points.length > 0 ? chartOf(points, { from, to, invert, goal }) : null;
  return (
    <section
      aria-labelledby={`${id}-title`}
      className='tile flex min-w-0 animate-rise flex-col gap-4 p-5 sm:p-6'
    >
      <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
        <h2
          id={`${id}-title`}
          className='m-0 font-sans text-xs font-extrabold tracking-[.08em] text-muted-foreground uppercase'
        >
          {text.title}
        </h2>
        {latest ? (
          <span
            className={cn(
              'font-heading text-[28px] leading-none font-bold',
              tone === 'primary'
                ? 'text-primary [text-shadow:0_0_24px_var(--glow-primary)]'
                : 'text-highlight',
            )}
          >
            {formatValue(latest.value)}
          </span>
        ) : null}
      </div>

      {chart ? (
        <div className='pl-16'>
          <div className='relative h-[200px] sm:h-[240px]'>
            {chart.ticks.map((tick) => (
              <span
                key={tick.value}
                aria-hidden
                className='absolute right-full mr-3 -translate-y-1/2 text-xs font-bold whitespace-nowrap text-muted-foreground tabular-nums'
                style={{ top: `${tick.y}%` }}
              >
                {formatTick(tick.value)}
              </span>
            ))}
            <svg
              aria-hidden
              viewBox='0 0 100 100'
              preserveAspectRatio='none'
              className='absolute inset-0 size-full overflow-visible'
            >
              <defs>
                <linearGradient id={`${id}-fill`} x1='0' x2='0' y1='0' y2='1'>
                  <stop offset='0' stopColor={stroke} stopOpacity='.28' />
                  <stop offset='1' stopColor={stroke} stopOpacity='0' />
                </linearGradient>
              </defs>
              {chart.ticks.map((tick) => (
                <line
                  key={tick.value}
                  x1='0'
                  x2='100'
                  y1={tick.y}
                  y2={tick.y}
                  stroke='var(--border)'
                  strokeWidth='1'
                  vectorEffect='non-scaling-stroke'
                />
              ))}
              {chart.area ? <path d={chart.area} fill={`url(#${id}-fill)`} /> : null}
              <path
                d={chart.line}
                fill='none'
                stroke={stroke}
                strokeWidth='2.5'
                strokeLinejoin='round'
                strokeLinecap='round'
                vectorEffect='non-scaling-stroke'
              />
              {chart.goal ? (
                <line
                  x1='0'
                  x2='100'
                  y1={chart.goal.y}
                  y2={chart.goal.y}
                  stroke='var(--foreground)'
                  strokeOpacity='.55'
                  strokeWidth='1.5'
                  strokeDasharray='6 5'
                  vectorEffect='non-scaling-stroke'
                />
              ) : null}
            </svg>
            {/* Dots are HTML: inside the stretched SVG a circle would turn into an ellipse. */}
            {chart.points.map((p, index) =>
              chart.points.length <= DOTS_UP_TO || index === chart.points.length - 1 ? (
                <span
                  key={p.day}
                  aria-hidden
                  className={cn(
                    'pointer-events-none absolute -translate-1/2 rounded-full border-2 border-card',
                    index === chart.points.length - 1 ? 'size-3' : 'size-2',
                    tone === 'primary' ? 'bg-primary' : 'bg-highlight',
                  )}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                />
              ) : null,
            )}
            {chart.goal ? (
              <span
                aria-hidden
                className='pointer-events-none absolute left-2 -translate-y-[calc(100%+4px)] rounded-full bg-muted px-2.5 py-0.5 text-xs font-extrabold whitespace-nowrap text-foreground'
                style={{ top: `${chart.goal.y}%` }}
              >
                {`${text.goal} · ${formatValue(chart.goal.value)}`}
              </span>
            ) : null}
            <ChartReadout
              label={text.explore}
              tone={tone}
              points={chart.points.map((p) => ({
                key: p.day,
                x: p.x,
                y: p.y,
                day: formatDay(p.day),
                value: formatValue(p.value),
              }))}
            />
          </div>
          <div
            aria-hidden
            className='mt-2 flex justify-between text-xs font-bold text-muted-foreground'
          >
            <span>{formatDay(from)}</span>
            <span>{formatDay(to)}</span>
          </div>
        </div>
      ) : (
        <p className='m-0 py-16 text-center text-sm font-bold text-muted-foreground'>
          {text.empty}
        </p>
      )}
      {points.length === 1 ? (
        <p className='m-0 text-sm font-bold text-muted-foreground'>{text.oneDay}</p>
      ) : null}

      <table className='sr-only'>
        <caption>{text.table}</caption>
        <thead>
          <tr>
            <th scope='col'>{text.day}</th>
            <th scope='col'>{text.title}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.day}>
              <th scope='row'>{formatDay(p.day)}</th>
              <td>{formatValue(p.value)}</td>
            </tr>
          ))}
          {goal === null ? null : (
            <tr>
              <th scope='row'>{text.goal}</th>
              <td>{formatValue(goal)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
