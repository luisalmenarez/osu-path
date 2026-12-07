import { Sparkles, Target } from 'lucide-react';
import Form from 'next/form';
import Link from 'next/link';

import { isMilestone, MAX_GOAL_RANK } from '@/features/ladder/rules';
import type { Messages } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils';

const eyebrow = 'text-xs font-extrabold tracking-[.08em] uppercase';

function Suggestion({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className='rounded-[18px] border border-border bg-muted px-4 py-3.5'>
      <div className='text-[13px] font-bold text-muted-foreground'>{label}</div>
      <div className='font-heading text-[28px] font-bold text-highlight'>{value}</div>
      {note ? <div className='text-[13px] font-bold text-muted-foreground'>{note}</div> : null}
    </div>
  );
}

/**
 * The goal: the pp it takes, how far along the player is, the play that gets them there, and the
 * picker. Changing the goal is a plain GET (?meta=250): the server reads that rank's page.
 */
export function GoalPanel({
  goal,
  missing,
  share,
  ways,
  best,
  choices,
  countryRank,
  path,
  messages: { t, f },
}: {
  goal: { rank: number; pp: number | null; kind: 'chosen' | 'realistic' | 'fallback' };
  missing: number;
  /** The player's pp over the goal's, 0 to 1. */
  share: number;
  /** The ways to get there that are within reach, as the cards show them. */
  ways: { label: string; value: string; note?: string }[];
  best: number;
  choices: number[];
  countryRank: number;
  /** This page's path, in its language, without the query. */
  path: string;
  messages: Messages;
}) {
  const rank = f.rank(goal.rank);
  const realistic = goal.kind !== 'chosen';
  const chip = (selected: boolean) =>
    cn(
      'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-extrabold no-underline focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none',
      selected
        ? 'border-transparent bg-primary text-primary-foreground shadow-[0_10px_30px_-10px_var(--glow-primary)]'
        : 'glass border-border text-foreground hover:border-primary',
    );
  return (
    <section
      aria-labelledby='meta'
      className='tile relative flex animate-rise flex-col gap-5 overflow-hidden p-6 shadow-[var(--tile-shadow),0_40px_100px_-50px_var(--glow-highlight)] [animation-delay:.08s] sm:p-7 min-[1001px]:col-span-7'
    >
      <Target
        aria-hidden
        className='pointer-events-none absolute -top-6 -right-6 size-40 text-highlight opacity-[.12]'
        strokeWidth={1.25}
      />
      <div className='flex flex-col gap-1'>
        <div className={`${eyebrow} text-highlight`}>{t.ladder.goal}</div>
        <h2 id='meta' className='m-0 text-[34px] leading-tight font-semibold'>
          {t.ladder.goalName(goal.rank, isMilestone(goal.rank), f)}
        </h2>
        {realistic ? (
          <p className='m-0 text-sm font-bold text-muted-foreground'>
            {goal.kind === 'realistic'
              ? t.ladder.realisticNote(f.pp(best))
              : t.ladder.realisticFallback}
          </p>
        ) : null}
      </div>

      {goal.pp === null ? (
        <p className='m-0 text-muted-foreground'>{t.ladder.goalUnavailable}</p>
      ) : missing <= 0 ? (
        <p className='m-0 text-muted-foreground'>{t.ladder.reached(rank)}</p>
      ) : (
        <>
          <div className='flex flex-col gap-3'>
            <div className='flex flex-wrap items-baseline gap-x-3'>
              <span className='text-[15px] font-extrabold text-muted-foreground'>
                {t.ladder.missing}
              </span>
              <span
                data-testid='pp-missing'
                className='font-heading text-[52px] leading-none font-bold text-primary [text-shadow:0_0_32px_var(--glow-primary)] sm:text-[64px]'
              >
                {f.pp(missing)}
              </span>
            </div>
            <div className='h-3 overflow-hidden rounded-full bg-muted'>
              <div
                className='h-full animate-fill rounded-full bg-brand-bar shadow-[0_0_16px_var(--glow-primary)]'
                style={{ width: `${share * 100}%` }}
              />
            </div>
            <p className='m-0 text-sm font-bold text-muted-foreground'>
              {t.ladder.progress(f.percent(share * 100))} · {t.ladder.goalAt(rank, f.pp(goal.pp))}
            </p>
          </div>
          <div className='flex flex-col gap-2.5'>
            <h3 className={`m-0 font-sans ${eyebrow} text-muted-foreground`}>{t.ladder.toReach}</h3>
            <div className='grid grid-cols-1 gap-3 min-[420px]:grid-cols-2'>
              {ways.map((way) => (
                <Suggestion key={way.label} {...way} />
              ))}
            </div>
          </div>
        </>
      )}

      <div className='mt-auto flex flex-col gap-2.5 border-t border-border pt-5'>
        <h3 className={`m-0 font-sans ${eyebrow} text-muted-foreground`}>{t.ladder.pickGoal}</h3>
        <div className='flex flex-wrap items-center gap-2'>
          <Link
            href={path}
            scroll={false}
            aria-current={realistic ? 'true' : undefined}
            className={chip(realistic)}
          >
            <Sparkles aria-hidden className='size-4' />
            {t.ladder.realistic}
          </Link>
          {choices.map((choice) => {
            const selected = !realistic && choice === goal.rank;
            return (
              <Link
                key={choice}
                href={`${path}?meta=${choice}`}
                scroll={false}
                aria-current={selected ? 'true' : undefined}
                className={chip(selected)}
              >
                {t.ladder.goalName(choice, true, f)}
              </Link>
            );
          })}
          <Form action={path} scroll={false} className='flex items-center gap-2'>
            <label htmlFor='otra-meta' className='sr-only'>
              {t.ladder.customGoal}
            </label>
            <input
              id='otra-meta'
              name='meta'
              type='number'
              inputMode='numeric'
              required
              min={1}
              max={Math.min(countryRank - 1, MAX_GOAL_RANK)}
              placeholder={t.ladder.customGoal}
              className='h-11 w-[11.5rem] rounded-full border border-border bg-muted px-4 text-sm font-bold text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
            />
            <button
              type='submit'
              className='inline-flex min-h-11 cursor-pointer items-center rounded-full border border-highlight px-4 text-sm font-extrabold text-highlight focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
            >
              {t.ladder.apply}
            </button>
          </Form>
        </div>
      </div>
    </section>
  );
}
