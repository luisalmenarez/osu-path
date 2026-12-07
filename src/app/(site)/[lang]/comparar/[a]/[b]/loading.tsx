import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { ROUTES } from '@/config/routes';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { requestLocale } from '@/lib/i18n/request';

/** The comparison while osu! answers, with the shape of each block. */
export default async function CompareLoading() {
  // A loading screen gets no params: the language comes from the proxy's header.
  const locale = await requestLocale();
  const { t } = getDictionary(locale);
  const block = 'tile motion-safe:animate-pulse';
  return (
    <>
      <SiteHeader locale={locale} path={ROUTES.compare}>
        <PlayerSearch variant='header' locale={locale} />
      </SiteHeader>
      <main
        aria-busy
        className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-12 px-4 pt-9 pb-[72px] sm:px-8'
      >
        <span role='status' className='sr-only'>
          {t.compare.loading}
        </span>
        <div className='grid grid-cols-1 items-center gap-4 md:grid-cols-[minmax(0,1fr)_80px_minmax(0,1fr)]'>
          <div className={`${block} h-[236px] rounded-card`} />
          <div className='mx-auto size-16 rounded-full bg-muted motion-safe:animate-pulse' />
          <div className={`${block} h-[236px] rounded-card`} />
        </div>
        <div className='grid grid-cols-1 gap-4 min-[1001px]:grid-cols-12'>
          <div className={`${block} h-[460px] min-[1001px]:col-span-5`} />
          <div className={`${block} h-[460px] min-[1001px]:col-span-7`} />
        </div>
      </main>
    </>
  );
}
