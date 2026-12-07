import { formatFor } from '@/lib/format';

import { en } from './dictionaries/en';
import { type Dictionary, es } from './dictionaries/es';
import type { Locale } from './locales';

const DICTIONARIES: Record<Locale, Dictionary> = { es, en };

/** A language's texts and its format, for a page and what it renders. */
export function getDictionary(locale: Locale) {
  return { t: DICTIONARIES[locale], f: formatFor(locale), locale };
}

export type Messages = ReturnType<typeof getDictionary>;
export type { Dictionary };
