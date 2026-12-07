import Link from 'next/link';

import { Avatar } from '@/components/shared/Avatar';
import type { Messages } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils';

import { MiniRadar, type Triad } from './MiniRadar';

/** A top as the list shows it: its style and the three axes the radar draws, with their values. */
export type TopSummary = {
  style: 'dt' | 'nomod' | 'mixed';
  accuracy: number;
  bpm: number | null;
  length: number | null;
  axes: Triad;
} | null;

export type Neighbor = {
  id: number;
  username: string;
  rank: number;
  pp: number;
  avatarUrl: string;
  /** Their profile on osu!path, in the page's language. */
  href: string;
  summary: TopSummary;
};

const STYLE_CHIP = {
  dt: 'bg-primary text-primary-foreground',
  nomod: 'bg-highlight text-primary-foreground',
  mixed: 'border border-border bg-muted text-muted-foreground',
} as const;

const ROW =
  'grid grid-cols-[2.5rem_2.75rem_minmax(0,1fr)_52px_auto] items-center gap-2.5 rounded-[18px] px-2.5 py-2 sm:grid-cols-[3.25rem_2.75rem_minmax(0,1fr)_60px_6.5rem] sm:gap-3.5 sm:px-3.5';

function Row({
  neighbor,
  own,
  you,
  playerPp,
  reach,
  messages: { t, f },
}: {
  neighbor: Neighbor;
  own: Triad | undefined;
  you: boolean;
  playerPp: number;
  /** Their lead over the player as a share of the biggest lead in the list, 0 to 1. */
  reach: number;
  messages: Messages;
}) {
  const { username, rank, pp, summary } = neighbor;
  const diff = pp - playerPp;
  const radarLabel = summary
    ? t.ladder.radar(
        username,
        f.percent(summary.accuracy, 1),
        summary.bpm === null ? '—' : f.integer(summary.bpm),
        summary.length === null ? '—' : f.duration(summary.length),
      )
    : null;
  const content = (
    <>
      <span className='font-heading text-base font-semibold text-muted-foreground sm:text-lg'>
        {f.rank(rank)}
      </span>
      <Avatar src={neighbor.avatarUrl} name={username} size={44} />
      <span className='flex min-w-0 items-center gap-4'>
        <span className='flex min-w-0 flex-col items-start gap-1'>
          <span className='max-w-full truncate text-[15px] font-extrabold sm:text-base'>
            {username}
          </span>
          <span className='flex gap-1.5'>
            {you ? (
              <span className='rounded-full bg-brand px-2 py-px text-[11px] font-extrabold text-primary-foreground'>
                {t.ladder.you}
              </span>
            ) : null}
            {summary ? (
              <span
                className={cn(
                  'rounded-full px-2 py-px text-[11px] font-extrabold whitespace-nowrap',
                  STYLE_CHIP[summary.style],
                )}
              >
                {t.ladder.styleShort[summary.style]}
              </span>
            ) : null}
          </span>
        </span>
        {/* How far ahead they are, against the farthest: on wide screens, where there is room. */}
        <span
          aria-hidden
          className='ml-auto hidden h-1.5 w-full max-w-48 overflow-hidden rounded-full bg-muted sm:block'
        >
          <span
            className='block h-full rounded-full bg-brand-bar'
            style={{ width: `${Math.max(0, reach) * 100}%` }}
          />
        </span>
      </span>
      {summary && radarLabel ? (
        <MiniRadar axes={summary.axes} own={you ? undefined : own} label={radarLabel} />
      ) : (
        <span />
      )}
      <span className='flex flex-col items-end text-right'>
        <span className='font-heading text-base font-semibold whitespace-nowrap sm:text-lg'>
          {f.pp(pp)}
        </span>
        {you ? null : (
          <span
            className={cn(
              'text-[13px] font-extrabold whitespace-nowrap',
              diff >= 0 ? 'text-primary' : 'text-highlight',
            )}
          >
            <span aria-hidden>{`${diff >= 0 ? '+' : '−'}${f.pp(Math.abs(diff))}`}</span>
            <span className='sr-only'>
              {diff >= 0 ? t.ladder.ahead(f.pp(diff)) : t.ladder.behind(f.pp(-diff))}
            </span>
          </span>
        )}
      </span>
    </>
  );
  if (you) {
    return (
      <div className={cn(ROW, 'gradient-border shadow-[0_18px_50px_-24px_var(--glow-primary)]')}>
        {content}
      </div>
    );
  }
  return (
    <Link
      href={neighbor.href}
      className={cn(
        ROW,
        'border border-transparent text-foreground no-underline transition-colors hover:border-border hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none',
      )}
    >
      {content}
    </Link>
  );
}

/** The players right above in the country, best first, and the player at the bottom. */
export function NeighborList({
  neighbors,
  player,
  country,
  messages,
}: {
  neighbors: Neighbor[];
  player: Neighbor;
  country: string;
  messages: Messages;
}) {
  const { t } = messages;
  const own = player.summary?.axes;
  const farthest = Math.max(1, ...neighbors.map((neighbor) => neighbor.pp - player.pp));
  return (
    <section
      aria-labelledby='cercanos'
      className='tile flex animate-rise flex-col gap-4 p-3 [animation-delay:.16s] sm:p-6 min-[1001px]:col-span-7'
    >
      <header className='flex flex-col gap-1.5 px-2 pt-2 sm:px-0 sm:pt-0'>
        <h2 id='cercanos' className='m-0 text-2xl font-semibold'>
          {t.ladder.nearby}
        </h2>
        <p className='m-0 text-[15px] leading-[1.45] text-muted-foreground'>
          {t.ladder.nearbyNote(neighbors.length, country)}
        </p>
        <p className='m-0 flex items-center gap-2 text-[13px] font-bold text-muted-foreground'>
          <MiniRadar
            axes={{ accuracy: 0.8, bpm: 0.55, stamina: 0.65 }}
            own={{ accuracy: 0.6, bpm: 0.8, stamina: 0.45 }}
          />
          {t.ladder.legend}
        </p>
      </header>
      <ol aria-label={t.ladder.nearby} className='m-0 flex list-none flex-col gap-1 p-0'>
        {[...neighbors, player].map((neighbor, index) => (
          <li
            key={neighbor.id}
            className='animate-rise'
            style={{ animationDelay: `${0.2 + index * 0.03}s` }}
          >
            <Row
              neighbor={neighbor}
              own={own}
              you={neighbor === player}
              playerPp={player.pp}
              reach={(neighbor.pp - player.pp) / farthest}
              messages={messages}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}
