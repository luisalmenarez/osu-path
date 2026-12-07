import { ArrowDown, ArrowUp, Equal } from 'lucide-react';
import type { CSSProperties } from 'react';

import type { PlayerProfile } from '@/features/profile/profile-data';
import { radarValues } from '@/features/profile/radar';
import { axisGaps, radarAxes, type Range, spanOnScale } from '@/features/profile/rules';
import type { Messages } from '@/lib/i18n/dictionaries';
import { SCALES } from '@/lib/skill-scales';
import { cn } from '@/lib/utils';

import { CompareRadar } from './CompareRadar';
import { type Side, TONE, VersusCards } from './VersusCards';

type Ok = Extract<PlayerProfile, { status: 'ok' }>;

const eyebrow = 'text-xs font-extrabold tracking-[.08em] text-muted-foreground uppercase';
const rise = (delay: number): CSSProperties => ({ animationDelay: `${delay}s` });

function Legend({ first, second }: { first: string; second: string }) {
  return (
    <div className='flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-extrabold'>
      {(
        [
          ['first', first],
          ['second', second],
        ] as const
      ).map(([side, name]) => (
        <span key={side} className='flex items-center gap-2'>
          <span aria-hidden className={cn('size-3 rounded-full', TONE[side].bar)} />
          {name}
        </span>
      ))}
    </div>
  );
}

type RangeRow = { side: Side; name: string; range: Range | null };

function RangeCompare({
  title,
  rows,
  scale,
  format,
  scaleFormat,
  unit = '',
  delay,
}: {
  title: string;
  rows: RangeRow[];
  scale: { min: number; max: number };
  format: (value: number) => string;
  scaleFormat: (value: number) => string;
  unit?: string;
  delay: number;
}) {
  return (
    <div className='tile flex animate-rise flex-col gap-3.5 px-[22px] py-5' style={rise(delay)}>
      <h3 className={`m-0 font-sans ${eyebrow}`}>{title}</h3>
      {rows.map(({ side, name, range }) => {
        const span = range && spanOnScale(range, scale);
        return (
          <div key={side} className='flex flex-col gap-1.5'>
            <div className='flex items-baseline justify-between gap-3'>
              <span className='truncate text-sm font-bold text-muted-foreground'>{name}</span>
              <span className={cn('font-heading text-xl font-bold', TONE[side].text)}>
                {range ? `${format(range.low)} – ${format(range.high)}${unit}` : '—'}
              </span>
            </div>
            <div className='relative h-2 rounded-full bg-muted'>
              {span ? (
                <div
                  className={cn(
                    'absolute inset-y-0 min-w-2.5 animate-fill rounded-full',
                    TONE[side].bar,
                  )}
                  style={{ left: `${span.left * 100}%`, width: `${span.width * 100}%` }}
                />
              ) : null}
            </div>
          </div>
        );
      })}
      <div className='flex justify-between text-xs font-bold text-muted-foreground'>
        <span>{`${scaleFormat(scale.min)}${unit}`}</span>
        <span>{`${scaleFormat(scale.max)}${unit}`}</span>
      </div>
    </div>
  );
}

/**
 * Two players side by side (docs/decisions.md, osu!path 018): their cards facing each other, both
 * on one radar with the gap on each axis in words, and their comfort ranges on the same scales.
 */
export function CompareView({
  first,
  second,
  messages,
}: {
  first: Ok;
  second: Ok;
  messages: Messages;
}) {
  const { t, f } = messages;
  const [a, b] = [first.player.username, second.player.username];
  const sideOf = ({ player, profile }: Ok) => {
    const axes = radarAxes(profile, player.hit_accuracy);
    return {
      axes,
      accuracy: player.hit_accuracy,
      values: radarValues(axes, player.hit_accuracy, f),
    };
  };
  const sides = [sideOf(first), sideOf(second)] as const;
  const gaps = axisGaps(sides[0], sides[1]);
  const rows = (key: 'stars' | 'bpm' | 'length'): RangeRow[] => [
    { side: 'first', name: a, range: first.profile.comfort[key] },
    { side: 'second', name: b, range: second.profile.comfort[key] },
  ];
  return (
    <>
      <h1 className='sr-only'>{t.compare.title(a, b)}</h1>
      <VersusCards first={first} second={second} messages={messages} />

      <section className='grid grid-cols-1 gap-4 min-[1001px]:grid-cols-12'>
        <div
          className='tile flex animate-rise flex-col gap-3 p-6 shadow-[var(--tile-shadow),0_40px_100px_-50px_var(--glow-highlight)] min-[1001px]:col-span-5'
          style={rise(0.15)}
        >
          <h2 className={`m-0 font-sans text-[13px] ${eyebrow}`}>{t.compare.skills}</h2>
          <CompareRadar
            first={sides[0].axes}
            second={sides[1].axes}
            axisNames={t.radar.axes}
            label={t.compare.radar(
              a,
              b,
              t.radar.description(sides[0].values),
              t.radar.description(sides[1].values),
            )}
          />
          <Legend first={a} second={b} />
        </div>
        <div
          className='tile flex animate-rise flex-col gap-3 p-6 min-[1001px]:col-span-7'
          style={rise(0.2)}
        >
          <h2 className={`m-0 font-sans text-[13px] ${eyebrow}`}>{t.compare.gaps}</h2>
          <ul className='m-0 flex list-none flex-col gap-2.5 p-0'>
            {gaps.map((gap) => {
              const { axis } = gap;
              const Icon = !gap.diff ? Equal : gap.diff > 0 ? ArrowUp : ArrowDown;
              const tone = !gap.diff
                ? 'bg-muted text-muted-foreground'
                : gap.diff > 0
                  ? 'bg-primary/15 text-primary'
                  : 'bg-highlight/15 text-highlight';
              return (
                <li
                  key={gap.axis}
                  className='grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 rounded-stat border border-border bg-card px-4 py-3 shadow-[var(--tile-shadow)]'
                >
                  <span className={cn('grid size-10 place-items-center rounded-full', tone)}>
                    <Icon aria-hidden className='size-5' />
                  </span>
                  <div className='flex min-w-0 flex-col gap-0.5'>
                    <div className='flex flex-wrap items-baseline justify-between gap-x-3'>
                      <span className='text-[13px] font-extrabold text-muted-foreground'>
                        {t.radar.axes[axis]}
                      </span>
                      <span className='text-sm font-extrabold'>
                        <span className='text-primary'>{sides[0].values[axis]}</span>
                        <span className='text-muted-foreground'> · </span>
                        <span className='text-highlight'>{sides[1].values[axis]}</span>
                      </span>
                    </div>
                    <p className='m-0 text-[17px] leading-snug font-bold'>
                      {t.compare.gap(gap, f, a, b)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby='rangos-comparados' className='flex flex-col gap-4'>
        <h2 id='rangos-comparados' className='m-0 text-[30px] font-semibold'>
          {t.compare.ranges}
        </h2>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
          <RangeCompare
            title={t.player.ranges.stars}
            rows={rows('stars')}
            scale={SCALES.stars}
            format={(n) => f.decimal(n)}
            scaleFormat={f.integer}
            unit='★'
            delay={0.25}
          />
          <RangeCompare
            title={t.player.ranges.bpm}
            rows={rows('bpm')}
            scale={SCALES.bpm}
            format={f.integer}
            scaleFormat={f.integer}
            delay={0.3}
          />
          <RangeCompare
            title={t.player.ranges.length}
            rows={rows('length')}
            scale={SCALES.length}
            format={f.duration}
            scaleFormat={f.duration}
            delay={0.35}
          />
        </div>
      </section>
    </>
  );
}
