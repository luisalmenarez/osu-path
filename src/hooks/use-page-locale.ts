'use client';

import { usePathname } from 'next/navigation';

import { DEFAULT_LOCALE, type Locale, splitLocale } from '@/lib/i18n/locales';

/** The language of the page on screen, from its address (/en/…), for client-only views. */
export function usePageLocale(): Locale {
  return splitLocale(usePathname() ?? '/').prefix ?? DEFAULT_LOCALE;
}
