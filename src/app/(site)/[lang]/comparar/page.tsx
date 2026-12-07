import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { comparePath, ROUTES } from '@/config/routes';
import { CompareSearch } from '@/features/profile/components/CompareSearch';
import { playerQuerySchema } from '@/features/profile/schema';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { DEFAULT_LOCALE, isLocale, localePath } from '@/lib/i18n/locales';

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/comparar'>): Promise<Metadata> {
  const { lang } = await params;
  const { t } = getDictionary(isLocale(lang) ? lang : DEFAULT_LOCALE);
  return { title: t.compare.fallbackTitle, description: t.compare.form.intro };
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
  return (
    <>
      <SiteHeader locale={locale} path={ROUTES.compare} />
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col items-center gap-6 px-4 pt-16 pb-[96px] text-center sm:px-8'>
        <h1 className='m-0 text-[clamp(36px,6vw,56px)] leading-[1.05] font-bold'>
          <span className='text-gradient'>{t.compare.form.title}</span>
        </h1>
        <p className='m-0 max-w-[560px] text-lg text-muted-foreground'>{t.compare.form.intro}</p>
        <CompareSearch messages={messages} />
      </main>
    </>
  );
}
