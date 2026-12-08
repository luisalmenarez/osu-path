/*
 * The site's languages (docs/decisions.md, osu!path 014): Spanish by default and without prefix
 * (/u/AlmeisZ), English under /en (/en/u/AlmeisZ). Pure: the proxy and the pages share it.
 */

export const LOCALES = ['es', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'es';

/** The chosen language, set when the switch is used. */
export const LOCALE_COOKIE = 'osu-path-lang';
/** The request's language, set by the proxy for the layouts that can't read the route. */
export const LOCALE_HEADER = 'x-locale';
/** The query that switches the language (?lang=en): the proxy saves it and drops it. */
export const LOCALE_PARAM = 'lang';

/** For Intl and <html lang>. */
export const LANGUAGE_TAG: Record<Locale, string> = { es: 'es-CO', en: 'en' };

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value);

/** A path of the site in a language: as it is in Spanish, under /en in English. */
export function localePath(locale: Locale, path: string): string {
  if (locale === DEFAULT_LOCALE) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

/** The language a path names with its prefix (/en/…, /es/…), and the path without it. */
export function splitLocale(pathname: string): { prefix: Locale | null; path: string } {
  const [, first, ...rest] = pathname.split('/');
  if (!isLocale(first)) return { prefix: null, path: pathname };
  return { prefix: first, path: `/${rest.join('/')}` };
}

/** The first of our languages the browser asks for (Accept-Language, by weight); else Spanish. */
export function negotiateLocale(acceptLanguage: string | null): Locale {
  const asked = (acceptLanguage ?? '')
    .split(',')
    .map((part, index) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = params.find((p) => p.trim().startsWith('q='));
      return {
        language: tag.toLowerCase().split('-')[0],
        weight: q ? Number(q.split('=')[1]) : 1,
        index,
      };
    })
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  return asked.map(({ language }) => language).find(isLocale) ?? DEFAULT_LOCALE;
}

/**
 * A page's canonical and its hreflang alternates (metadata `alternates`, the sitemap): one URL per
 * language, and x-default for the rest, in Spanish, the address without a prefix.
 */
export function alternatesFor(locale: Locale, path: string) {
  return {
    canonical: localePath(locale, path),
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [l, localePath(l, path)])),
      'x-default': path,
    },
  };
}
