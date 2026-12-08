import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { requestLocale } from '@/lib/i18n/request';

const pulse = 'tile rounded-card motion-safe:animate-pulse';

/** The progress page while the profile loads: its figures and its two charts. */
export default async function ProgressLoading() {
  // A loading screen gets no params: the language comes from the proxy's header.
  const locale = await requestLocale();
  return (
    <>
      <SiteHeader locale={locale} path='/'>
        <PlayerSearch variant='header' locale={locale} />
      </SiteHeader>
      <main
        aria-busy
        className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-8 px-4 pt-9 pb-[72px] sm:px-8'
      >
        <div className='grid grid-cols-1 gap-4 min-[640px]:grid-cols-2 min-[1001px]:grid-cols-4'>
          {['week', 'month', 'best', 'streak'].map((key) => (
            <div key={key} className={`${pulse} h-[112px]`} />
          ))}
        </div>
        <div className='grid grid-cols-1 gap-4 min-[1001px]:grid-cols-2'>
          <div className={`${pulse} h-[340px]`} />
          <div className={`${pulse} h-[340px]`} />
        </div>
      </main>
    </>
  );
}
