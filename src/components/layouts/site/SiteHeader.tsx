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
 * on the right (a link), the language and the theme.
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
          <span className='font-heading text-[22px] font-semibold'>{SITE.name}</span>
        </Link>
        {children}
        <div className='ml-auto flex items-center gap-2.5'>
          {actions}
          <LocaleSwitch current={locale} path={path} label={t.site.language} />
          <ThemeToggle labels={{ toLight: t.site.themeToLight, toDark: t.site.themeToDark }} />
        </div>
      </div>
    </header>
  );
}
