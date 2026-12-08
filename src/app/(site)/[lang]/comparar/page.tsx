import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { Breadcrumbs } from '@/components/layouts/site/Breadcrumbs';
import { PlayerTabs } from '@/components/layouts/site/PlayerTabs';
import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { compareFromPath, comparePath, playerPath, ROUTES } from '@/config/routes';
import { CompareSearch } from '@/features/profile/components/CompareSearch';
import { playerQuerySchema } from '@/features/profile/schema';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { alternatesFor, DEFAULT_LOCALE, isLocale, localePath } from '@/lib/i18n/locales';

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/comparar'>): Promise<Metadata> {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const { t } = getDictionary(locale);
  return {
    title: t.compare.fallbackTitle,
    description: t.compare.form.intro,
    alternates: alternatesFor(locale, ROUTES.compare),
    // Search engines skip the comparisons (osu!path 036); the profiles stay indexed.
    robots: { index: false, follow: true },
  };
}

/**
 * The comparison's form (the header's link), and where every comparison form lands: with two
 * players, on to /comparar/a/b.
 */
export default async function CompareFormPage({
  params,
  searchParams,
}: PageProps<'/[lang]/comparar'>) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const query = await searchParams;
  const [first, second] = (['a', 'b'] as const).map((key) => {
    const value = query[key];
    return playerQuerySchema.safeParse(Array.isArray(value) ? value[0] : value);
  });
  if (first?.success && second?.success) {
    redirect(localePath(locale, comparePath(first.data, second.data)));
  }
  const messages = getDictionary(locale);
  const { t } = messages;
  // From a player's "Comparar" tab (?a=…): their tabs, and they are the first player.
  const from = first?.success ? first.data : undefined;
  const trail = from
    ? [
        { label: from, href: localePath(locale, playerPath(from)) },
        { label: t.nav.compare, href: localePath(locale, compareFromPath(from)) },
      ]
    : [{ label: t.nav.compare, href: localePath(locale, ROUTES.compare) }];
  return (
    <>
      <SiteHeader locale={locale} path={ROUTES.compare} />
      <div className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-4 px-4 pt-6 sm:px-8'>
        <Breadcrumbs locale={locale} trail={trail} />
        {from ? <PlayerTabs locale={locale} name={from} current='compare' /> : null}
      </div>
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col items-center gap-6 px-4 pt-12 pb-[96px] text-center sm:px-8'>
        <h1 className='m-0 text-[clamp(36px,6vw,56px)] leading-[1.05] font-bold'>
          <span className='text-gradient'>{t.compare.form.title}</span>
        </h1>
        <p className='m-0 max-w-[560px] text-lg text-muted-foreground'>{t.compare.form.intro}</p>
        <CompareSearch firstDefault={from} messages={messages} />
      </main>
    </>
  );
}
