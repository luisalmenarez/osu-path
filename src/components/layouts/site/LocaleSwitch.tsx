'use client';

import { useSearchParams } from 'next/navigation';

import { type Locale, LOCALE_PARAM, LOCALES } from '@/lib/i18n/locales';

/**
 * ES / EN, as in the mockup: links to the same page with ?lang=, which the proxy saves and turns
 * into that language's address (docs/decisions.md, osu!path 014). They keep the page's own query
 * (?lista=…), which the tabs change in place.
 */
export function LocaleSwitch({
  current,
  path,
  label,
}: {
  current: Locale;
  /** The page without its language prefix: "/u/AlmeisZ". */
  path: string;
  label: string;
}) {
  const params = useSearchParams();
  const href = (locale: Locale) => {
    const query = new URLSearchParams(params);
    query.set(LOCALE_PARAM, locale);
    return `${path}?${query}`;
  };
  return (
    <nav
      aria-label={label}
      className='flex overflow-hidden rounded-full border border-border bg-muted'
    >
      {LOCALES.map((locale) => (
        <a
          key={locale}
          href={href(locale)}
          hrefLang={locale}
          lang={locale}
          aria-current={locale === current ? 'true' : undefined}
          className={
            locale === current
              ? 'inline-flex min-h-11 items-center rounded-full bg-primary px-3.5 text-sm font-extrabold text-primary-foreground no-underline focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
              : 'inline-flex min-h-11 items-center px-3.5 text-sm font-extrabold text-muted-foreground no-underline hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
          }
        >
          {locale.toUpperCase()}
        </a>
      ))}
    </nav>
  );
}
