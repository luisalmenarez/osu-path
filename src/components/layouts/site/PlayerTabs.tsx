import Link from 'next/link';

import {
  compareFromPath,
  playerNearbyPath,
  playerPath,
  playerPracticePath,
  playerProgressPath,
  playerRecentPath,
} from '@/config/routes';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { type Locale, localePath } from '@/lib/i18n/locales';
import { cn } from '@/lib/utils';

export type PlayerTab = 'summary' | 'nearby' | 'recent' | 'progress' | 'practice' | 'compare';

/**
 * A player's pages, one click apart: Resumen | Cercanos y meta | Recientes | Progreso | Práctica |
 * Comparar
 * (docs/decisions.md, osu!path 026, 030, 032 and 033). Links between pages, not ARIA tabs: the current one is aria-current.
 */
export function PlayerTabs({
  locale,
  name,
  current,
}: {
  locale: Locale;
  name: string;
  current: PlayerTab;
}) {
  const { t } = getDictionary(locale);
  const tabs: { key: PlayerTab; label: string; href: string }[] = [
    { key: 'summary', label: t.nav.summary, href: playerPath(name) },
    { key: 'nearby', label: t.nav.nearby, href: playerNearbyPath(name) },
    { key: 'recent', label: t.nav.recent, href: playerRecentPath(name) },
    { key: 'progress', label: t.nav.progress, href: playerProgressPath(name) },
    { key: 'practice', label: t.nav.practice, href: playerPracticePath(name) },
    { key: 'compare', label: t.nav.compare, href: compareFromPath(name) },
  ];
  return (
    <nav
      aria-label={t.nav.tabs(name)}
      // Six tabs don't fit a phone in one row, and scrolling could hide the current one: they wrap
      // into two rows there (osu!path 033).
      className='glass flex max-w-full flex-wrap self-start rounded-[24px] border border-border p-1 sm:flex-nowrap sm:overflow-x-auto sm:rounded-full'
    >
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={localePath(locale, tab.href)}
          aria-current={tab.key === current ? 'page' : undefined}
          className={cn(
            'inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-extrabold whitespace-nowrap no-underline focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none sm:px-5 sm:text-[15px]',
            tab.key === current
              ? 'bg-primary text-primary-foreground shadow-[0_8px_24px_-10px_var(--glow-primary)]'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
