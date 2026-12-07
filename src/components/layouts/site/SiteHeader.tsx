import { Compass, Swords } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { type Locale, localePath } from '@/lib/i18n/locales';

import { LocaleSwitch } from './LocaleSwitch';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

/**
 * The glass header, fixed on top: the logo, what the page adds next to it (a search), what it adds
 * on the right (a link), the map catalog, the comparison, the language and the theme.
 */
export function SiteHeader({
  locale,
  path,
  children,
  actions,
}: {
  locale: Locale;
  /** The page without its language prefix, for the language switch. */
  path: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const { t } = getDictionary(locale);
  return (
    <header className='glass sticky top-0 z-20 border-b border-border'>
      <div className='mx-auto flex max-w-[1344px] flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3.5 sm:px-8'>
        <Link
          href={localePath(locale, ROUTES.search)}
          className='flex min-h-11 items-center gap-2.5 rounded-full text-foreground no-underline'
        >
          <Logo />
          {/* Below 440 px only the logo: with the maps and the comparison the row is full. */}
          <span className='font-heading text-[22px] font-semibold max-[440px]:sr-only'>
            {SITE.name}
          </span>
        </Link>
        {children}
        <div className='ml-auto flex items-center gap-2.5'>
          {actions}
          {/* On a phone, only the icons: the logo, the language and the theme share the row. */}
          <Link
            href={localePath(locale, ROUTES.maps)}
            aria-label={t.maps.nav}
            aria-current={path.startsWith(ROUTES.maps) ? 'page' : undefined}
            className='inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-border bg-muted px-3 text-sm font-extrabold text-foreground no-underline hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none aria-[current=page]:border-highlight sm:px-4'
          >
            <Compass aria-hidden className='size-[18px] text-highlight' />
            <span aria-hidden className='hidden sm:inline'>
              {t.maps.nav}
            </span>
          </Link>
          <Link
            href={localePath(locale, ROUTES.compare)}
            aria-label={t.compare.headerLink}
            className='inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-border bg-muted px-3 text-sm font-extrabold text-foreground no-underline hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none sm:px-4'
          >
            <Swords aria-hidden className='size-[18px] text-primary' />
            <span aria-hidden className='hidden sm:inline'>
              {t.compare.headerLink}
            </span>
          </Link>
          <LocaleSwitch current={locale} path={path} label={t.site.language} />
          <ThemeToggle labels={{ toLight: t.site.themeToLight, toDark: t.site.themeToDark }} />
        </div>
      </div>
    </header>
  );
}
