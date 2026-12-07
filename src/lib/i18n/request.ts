import 'server-only';

import { headers } from 'next/headers';

import { DEFAULT_LOCALE, isLocale, type Locale, LOCALE_HEADER } from './locales';

/**
 * The request's language, as the proxy set it (src/proxy.ts): for what can't read the route's
 * [lang], such as the root layout, loading and not-found.
 */
export async function requestLocale(): Promise<Locale> {
  const locale = (await headers()).get(LOCALE_HEADER);
  return isLocale(locale) ? locale : DEFAULT_LOCALE;
}
