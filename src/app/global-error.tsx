'use client';

import './globals.css';

import { ErrorState } from '@/components/shared/ErrorState';
import { usePageLocale } from '@/hooks/use-page-locale';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { LANGUAGE_TAG } from '@/lib/i18n/locales';

/**
 * Replaces the root layout when that layout itself fails, so it brings its own
 * <html>, <body> and styles. It follows the system's theme: the app's theme
 * provider isn't here.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const locale = usePageLocale();
  return (
    <html lang={LANGUAGE_TAG[locale]}>
      <body>
        <title>{getDictionary(locale).t.errors.title}</title>
        <main className='mx-auto flex min-h-dvh max-w-4xl items-center p-4'>
          <ErrorState error={error} retry={retry} />
        </main>
      </body>
    </html>
  );
}
