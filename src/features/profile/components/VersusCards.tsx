import { ArrowLeftRight } from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties } from 'react';

import { PauseOffscreen } from '@/components/shared/PauseOffscreen';
import { comparePath, playerPath } from '@/config/routes';
import type { PlayerProfile } from '@/features/profile/profile-data';
import type { Messages } from '@/lib/i18n/dictionaries';
import { localePath } from '@/lib/i18n/locales';
import { cn } from '@/lib/utils';

import { PlayerAvatar } from './PlayerAvatar';

type Ok = Extract<PlayerProfile, { status: 'ok' }>;
export type Side = 'first' | 'second';

const eyebrow = 'text-xs font-extrabold tracking-[.08em] text-muted-foreground uppercase';
const rise = (delay: number): CSSProperties => ({ animationDelay: `${delay}s` });
/** Pink for the first player, cyan for the second, everywhere on the page. */
export const TONE = {
  first: {
    text: 'text-primary',
    bg: 'bg-primary',
    glow: 'shadow-[var(--tile-shadow),0_30px_80px_-40px_var(--glow-primary)]',
    avatar: 'shadow-[0_0_26px_var(--glow-primary)]',
    bar: 'bg-primary shadow-[0_0_12px_var(--glow-primary)]',
  },
  second: {
    text: 'text-highlight',
    bg: 'bg-highlight',
    glow: 'shadow-[var(--tile-shadow),0_30px_80px_-40px_var(--glow-highlight)]',
    avatar: 'shadow-[0_0_26px_var(--glow-highlight)]',
    bar: 'bg-highlight shadow-[0_0_12px_var(--glow-highlight)]',
  },
} as const;

function SideCard({ side, result, messages }: { side: Side; result: Ok; messages: Messages }) {
  const { t, f, locale } = messages;
  const { player, profile } = result;
  const country = f.country(player.countryCode);
  const tone = TONE[side];
  const mirrored = side === 'second';
  const stats = [
    { label: t.player.performance, value: f.pp(player.pp), strong: true },
    { label: t.player.countryRank(country), value: f.rank(player.country_rank), strong: false },
    { label: t.player.accuracy, value: f.percent(player.hit_accuracy, 2), strong: false },
  ];
  return (
    <article
      className={cn(
        'gradient-border relative flex animate-rise flex-col gap-5 overflow-hidden rounded-card p-6',
        tone.glow,
      )}
      style={rise(mirrored ? 0.1 : 0)}
    >
      <svg
        aria-hidden
        width='220'
        height='220'
        viewBox='0 0 300 300'
        className={cn(
          'pointer-events-none absolute -top-[80px] opacity-[.22]',
          mirrored ? '-right-[80px]' : '-left-[80px]',
        )}
      >
        {[140, 96, 52].map((r) => (
          <circle
            key={r}
            cx='150'
            cy='150'
            r={r}
            fill='none'
            stroke={mirrored ? 'var(--highlight)' : 'var(--primary)'}
            strokeWidth='3'
          />
        ))}
      </svg>
      <div
        className={cn('flex items-center gap-4', mirrored && 'md:flex-row-reverse md:text-right')}
      >
        <PlayerAvatar
          src={player.avatarUrl}
          name={player.username}
          className={cn('size-[72px]', tone.avatar)}
        />
        <div className={cn('flex min-w-0 flex-col gap-1.5', mirrored && 'md:items-end')}>
          <span className={cn(eyebrow, tone.text)}>
            {`${t.player.globalRank} ${f.rank(player.global_rank)}`}
          </span>
          <h2 className='m-0 text-[30px] leading-none font-bold break-words'>
            <Link
              href={localePath(locale, playerPath(player.username))}
              className='rounded-md text-foreground no-underline hover:underline focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
            >
              {player.username}
            </Link>
          </h2>
          <div className={cn('flex flex-wrap gap-1.5', mirrored && 'md:justify-end')}>
            <span
              className={cn(
                'rounded-full px-2.5 py-1 text-xs font-extrabold text-primary-foreground',
                tone.bg,
              )}
            >
              {t.style[profile.style.kind]}
            </span>
            <span className='rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground'>
              {country}
            </span>
          </div>
        </div>
      </div>
      <dl className='m-0 grid grid-cols-3 gap-2'>
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={cn(
              'flex min-w-0 flex-col justify-between gap-0.5 rounded-stat border border-border bg-muted px-3 py-2.5',
              mirrored && 'md:items-end md:text-right',
            )}
          >
            <dt className='text-xs leading-tight font-bold text-muted-foreground'>{stat.label}</dt>
            <dd
              className={cn(
                'm-0 font-heading text-[22px] leading-tight font-bold',
                stat.strong && tone.text,
              )}
            >
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

/** The medallion between the cards, with the logo's approach ring, and the way to swap them. */
function Versus({
  first,
  second,
  messages,
}: {
  first: string;
  second: string;
  messages: Messages;
}) {
  const { t, locale } = messages;
  const swap = t.compare.swap(first, second);
  return (
    <div className='flex items-center justify-center gap-4 md:flex-col'>
      <PauseOffscreen>
        <div aria-hidden className='relative grid size-20 place-items-center'>
          <span className='absolute inset-0 rounded-full border-2 border-highlight opacity-0 motion-safe:animate-approach' />
          <span className='grid size-16 place-items-center rounded-full bg-brand font-heading text-[26px] font-bold text-primary-foreground uppercase shadow-[0_0_36px_var(--glow-primary),0_0_48px_var(--glow-highlight)]'>
            {t.compare.vs}
          </span>
        </div>
      </PauseOffscreen>
      <Link
        href={localePath(locale, comparePath(second, first))}
        aria-label={swap}
        title={swap}
        className='glass grid size-11 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
      >
        <ArrowLeftRight aria-hidden className='size-[18px]' />
      </Link>
    </div>
  );
}

/** The two players' cards facing each other, with "vs" between them. */
export function VersusCards({
  first,
  second,
  messages,
}: {
  first: Ok;
  second: Ok;
  messages: Messages;
}) {
  const { t } = messages;
  const [a, b] = [first.player.username, second.player.username];
  return (
    <section
      aria-label={t.compare.title(a, b)}
      className='grid grid-cols-1 items-center gap-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'
    >
      <SideCard side='first' result={first} messages={messages} />
      <Versus first={a} second={b} messages={messages} />
      <SideCard side='second' result={second} messages={messages} />
    </section>
  );
}
