'use client';

import { TrendingUp } from 'lucide-react';
import { useId, useState } from 'react';

import { type Anchor, estimateRank, ppGain } from '@/features/ladder/rules';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/locales';

const eyebrow = 'text-xs font-extrabold tracking-[.08em] uppercase';
const MAX_PP = 2000;

/**
 * "If you set a play worth X": the total pp and the country rank it would bring, computed here
 * from the player's top as osu! weighs it (rules.ts), with nothing asked of the server.
 */
export function PpSimulator({
  pps,
  playerPp,
  countryRank,
  anchors,
  best,
  forGoal,
  locale,
}: {
  /** The pp of the player's top, best first. */
  pps: number[];
  playerPp: number;
  countryRank: number;
  anchors: Anchor[];
  best: number;
  /** The one play that reaches the goal, if there is one to reach. */
  forGoal: number | null;
  locale: Locale;
}) {
  const { t, f } = getDictionary(locale);
  const id = useId();
  const [value, setValue] = useState(String(Math.round(best)));
  const play = Math.min(MAX_PP, Math.max(0, Number(value) || 0));
  const gain = ppGain(pps, [play]);
  const total = playerPp + gain;
  const estimate = estimateRank(total, anchors);
  const climb = estimate ? countryRank - estimate.rank : 0;
  const sliderMax = Math.ceil((Math.max(best, forGoal ?? 0) * 1.5) / 50) * 50;
  const presets = [
    { label: t.ladder.simulator.best, pp: Math.round(best) },
    ...(forGoal ? [{ label: t.ladder.simulator.forGoal, pp: forGoal }] : []),
  ];

  return (
    <section
      aria-labelledby={`${id}-title`}
      className='glass flex animate-rise flex-col gap-5 rounded-tile border border-border p-6 shadow-[var(--tile-shadow),0_40px_100px_-50px_var(--glow-primary)] [animation-delay:.12s] sm:p-7'
    >
      <h2 id={`${id}-title`} className={`m-0 font-sans ${eyebrow} text-primary`}>
        {t.ladder.simulator.title}
      </h2>
      <div className='flex flex-col gap-3'>
        <label htmlFor={`${id}-pp`} className='text-lg font-extrabold'>
          {t.ladder.simulator.label}
        </label>
        <div className='flex items-center gap-3'>
          <input
            id={`${id}-pp`}
            type='number'
            inputMode='decimal'
            min={0}
            max={MAX_PP}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className='h-16 w-40 rounded-[18px] border border-border bg-muted px-4 font-heading text-[36px] font-bold text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
          />
          <span className='font-heading text-2xl font-semibold text-muted-foreground'>pp</span>
        </div>
        <input
          type='range'
          aria-label={t.ladder.simulator.slider}
          min={0}
          max={sliderMax}
          step={1}
          value={Math.min(play, sliderMax)}
          onChange={(event) => setValue(event.target.value)}
          className='h-6 w-full cursor-pointer accent-primary'
        />
        <div className='flex flex-wrap items-center gap-2'>
          <span className='text-[13px] font-bold text-muted-foreground'>
            {t.ladder.simulator.presets}
          </span>
          {presets.map((preset) => (
            <button
              key={preset.label}
              type='button'
              onClick={() => setValue(String(preset.pp))}
              className='inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[13px] font-extrabold text-foreground hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
            >
              {preset.label}
              <span className='text-primary'>{f.pp(preset.pp)}</span>
            </button>
          ))}
        </div>
      </div>

      <output
        htmlFor={`${id}-pp`}
        aria-live='polite'
        className='flex flex-col gap-4 rounded-[18px] border border-border bg-card p-5'
      >
        {gain < 0.5 ? (
          <span className='text-[15px] font-bold text-muted-foreground'>
            {t.ladder.simulator.noGain}
          </span>
        ) : (
          <>
            <span className='flex flex-col gap-0.5'>
              <span className='text-[13px] font-bold text-muted-foreground'>
                {t.ladder.simulator.gain}
              </span>
              <span className='flex flex-wrap items-baseline gap-x-2.5'>
                <span className='font-heading text-[40px] leading-tight font-bold text-highlight [text-shadow:0_0_28px_var(--glow-highlight)]'>
                  +{f.pp(gain)}
                </span>
                <span className='text-[15px] font-extrabold'>
                  {t.ladder.simulator.total(f.pp(total))}
                </span>
              </span>
            </span>
            {estimate ? (
              <span className='flex flex-col gap-0.5 border-t border-border pt-4'>
                <span className='text-[13px] font-bold text-muted-foreground'>
                  {estimate.above ? t.ladder.simulator.above : t.ladder.simulator.near}
                </span>
                <span className='flex flex-wrap items-baseline gap-x-2.5'>
                  <span className='text-gradient font-heading text-[40px] leading-tight font-bold'>
                    {f.rank(estimate.rank)}
                  </span>
                  {estimate.above ? (
                    <span className='text-[15px] font-extrabold'>
                      {t.ladder.simulator.orBetter}
                    </span>
                  ) : null}
                  <span className='inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[13px] font-extrabold text-primary'>
                    {climb > 0 ? <TrendingUp aria-hidden className='size-4' /> : null}
                    {climb > 0
                      ? t.ladder.simulator.climb(f.integer(climb))
                      : t.ladder.simulator.stay}
                  </span>
                </span>
              </span>
            ) : null}
          </>
        )}
      </output>
      <p className='m-0 text-[13px] leading-[1.45] text-muted-foreground'>
        {t.ladder.simulator.note}
      </p>
    </section>
  );
}
