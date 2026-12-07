import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { AmbientBackground } from '@/components/layouts/site/AmbientBackground';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { isLocale, LANGUAGE_TAG, LOCALES } from '@/lib/i18n/locales';

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const { t } = getDictionary(lang);
  return {
    description: t.site.description,
    openGraph: { locale: LANGUAGE_TAG[lang], alternateLocale: LOCALES.filter((l) => l !== lang) },
  };
}

/**
 * The public site (the search and the player) in one language (docs/decisions.md, osu!path 014):
 * ambient background and the footer's notice.
 */
export default async function SiteLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { t } = getDictionary(lang);
  return (
    <div className='relative min-h-dvh overflow-clip bg-background text-foreground'>
      <AmbientBackground />
      {children}
      <footer className='relative z-[1] border-t border-border'>
        <p className='mx-auto max-w-[1344px] px-4 py-6 text-sm text-muted-foreground sm:px-8'>
          {t.site.footer}
        </p>
      </footer>
    </div>
  );
}
