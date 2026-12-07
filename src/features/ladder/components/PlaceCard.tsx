import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { PauseOffscreen } from '@/components/shared/PauseOffscreen';
import type { Messages } from '@/lib/i18n/dictionaries';

import { Avatar } from './Avatar';

const eyebrow = 'text-xs font-extrabold tracking-[.08em] uppercase';

/** Who the page is about and their place in the country, with the way back to their profile. */
export function PlaceCard({
  player,
  country,
  profileHref,
  messages: { t, f },
}: {
  player: {
    username: string;
    avatarUrl: string;
    countryRank: number | null;
    global_rank?: number | null;
    hit_accuracy: number;
    pp: number;
  };
  country: string;
  profileHref: string;
  messages: Messages;
}) {
  return (
    <section
      aria-label={t.ladder.place(country)}
      className='gradient-border relative flex animate-rise flex-col gap-6 overflow-hidden rounded-card p-6 shadow-[var(--tile-shadow),0_40px_100px_-40px_var(--glow-primary)] sm:p-7 min-[1001px]:col-span-5'
    >
      {/* osu!'s approach circles, closing in on the rank. */}
      <PauseOffscreen className='pointer-events-none absolute -right-[70px] -bottom-[80px] size-[260px] opacity-[.3]'>
        <svg
          aria-hidden
          width='260'
          height='260'
          viewBox='0 0 300 300'
          className='absolute inset-0'
        >
          <circle cx='150' cy='150' r='140' fill='none' stroke='var(--primary)' strokeWidth='3' />
          <circle cx='150' cy='150' r='96' fill='none' stroke='var(--highlight)' strokeWidth='3' />
        </svg>
        {/* On an HTML box of its own, so the GPU runs the ring (osu!path 027). */}
        <span className='absolute inset-0 animate-approach'>
          <svg
            aria-hidden
            width='260'
            height='260'
            viewBox='0 0 300 300'
            className='absolute inset-0'
          >
            <circle cx='150' cy='150' r='52' fill='none' stroke='var(--primary)' strokeWidth='3' />
          </svg>
        </span>
      </PauseOffscreen>
      <div className='flex items-center gap-4'>
        <span className='rounded-full bg-brand p-[3px] shadow-[0_0_28px_var(--glow-primary)]'>
          <Avatar src={player.avatarUrl} name={player.username} size={68} />
        </span>
        <div className='flex min-w-0 flex-col gap-1'>
          <div className={`${eyebrow} text-muted-foreground`}>{t.ladder.place(country)}</div>
          <h1 className='m-0 text-[34px] leading-none font-bold break-words sm:text-[40px]'>
            {player.username}
          </h1>
        </div>
      </div>
      <div className='relative flex flex-wrap items-end gap-x-8 gap-y-3'>
        <div className='flex flex-col'>
          <span className='text-[13px] font-bold text-muted-foreground'>
            {t.player.countryRank(country)}
          </span>
          <span className='text-gradient font-heading text-[72px] leading-[.95] font-bold sm:text-[88px]'>
            {f.rank(player.countryRank)}
          </span>
        </div>
        <div className='flex flex-col pb-2'>
          <span className='text-[13px] font-bold text-muted-foreground'>
            {t.player.performance}
          </span>
          <span className='font-heading text-[30px] font-bold text-primary [text-shadow:0_0_24px_var(--glow-primary)]'>
            {f.pp(player.pp)}
          </span>
        </div>
      </div>
      <dl className='relative m-0 grid grid-cols-2 gap-3'>
        {[
          { label: t.player.globalRank, value: f.rank(player.global_rank), tone: '' },
          {
            label: t.player.accuracy,
            value: f.percent(player.hit_accuracy, 2),
            tone: 'text-highlight',
          },
        ].map((stat) => (
          <div key={stat.label} className='glass rounded-[18px] border border-border px-4 py-3'>
            <dt className='text-[13px] font-bold text-muted-foreground'>{stat.label}</dt>
            <dd className={`m-0 font-heading text-[26px] font-bold ${stat.tone}`}>{stat.value}</dd>
          </div>
        ))}
      </dl>
      <Link
        href={profileHref}
        className='glass relative mt-auto inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-border px-[18px] text-[15px] font-extrabold text-foreground no-underline hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
      >
        <ArrowLeft aria-hidden className='size-4' />
        {t.ladder.back}
      </Link>
    </section>
  );
}
