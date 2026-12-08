import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { requestLocale } from '@/lib/i18n/request';

/** The practice list while it loads, as blocks. */
export default async function PracticeLoading() {
  // A loading screen gets no params: the language comes from the proxy's header.
  const locale = await requestLocale();
  const { t } = getDictionary(locale);
  const block = 'tile motion-safe:animate-pulse';
  return (
    <>
      <SiteHeader locale={locale} path='/'>
        <PlayerSearch variant='header' locale={locale} />
      </SiteHeader>
      <main
        aria-busy
        aria-label={t.practice.loading}
        className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-6 px-4 pt-9 pb-[72px] sm:px-8'
      >
        <div className={`${block} h-[120px]`} />
        <div className={`${block} h-[360px]`} />
      </main>
    </>
  );
}
