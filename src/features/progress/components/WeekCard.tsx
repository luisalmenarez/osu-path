import { ChevronRight, TrendingUp } from 'lucide-react';
import Link from 'next/link';

import { change, type Day, placesOf } from '@/features/progress/rules';
import type { Messages } from '@/lib/i18n/dictionaries';

/**
 * On the player's summary: "Esta semana: +X pp, +Y puestos", leading to their progress
 * (osu!path 032). Whatever the week doesn't have yet is left out.
 */
export function WeekCard({
  history,
  today,
  country,
  href,
  messages: { t, f },
}: {
  history: readonly Day[];
  today: string;
  country: string;
  href: string;
  messages: Messages;
}) {
  const gained = change(history, 7, today);
  const places = placesOf(gained);
  const parts = [
    gained.pp === null ? null : f.ppChange(gained.pp),
    places && t.progress.places(places.places, places.scope === 'global', country, f),
  ].filter((part) => part !== null);
  return (
    <Link
      href={href}
      className='tile group flex animate-rise items-center gap-4 px-[22px] py-4 no-underline focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
    >
      <span className='grid size-11 shrink-0 place-items-center rounded-full bg-muted text-primary'>
        <TrendingUp aria-hidden className='size-5' />
      </span>
      <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <span className='text-xs font-extrabold tracking-[.08em] text-muted-foreground uppercase'>
          {t.progress.card.title}
        </span>
        <span className='font-heading text-lg leading-tight font-bold text-foreground'>
          {parts.length > 0 ? parts.join(' · ') : t.progress.noChange}
        </span>
      </span>
      <span className='flex shrink-0 items-center gap-1 text-sm font-extrabold text-primary'>
        <span className='hidden sm:inline'>{t.progress.card.link}</span>
        <ChevronRight
          aria-hidden
          className='size-5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5'
        />
        <span className='sr-only sm:hidden'>{t.progress.card.link}</span>
      </span>
    </Link>
  );
}
