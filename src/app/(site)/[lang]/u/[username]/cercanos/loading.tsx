import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { LadderSkeleton } from '@/features/ladder/components/LadderSkeleton';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { requestLocale } from '@/lib/i18n/request';

/** The nearby page while the profile loads: its own shape, not the profile's. */
export default async function NearbyLoading() {
  // A loading screen gets no params: the language comes from the proxy's header.
  const locale = await requestLocale();
  const { t } = getDictionary(locale);
  return (
    <>
      <SiteHeader locale={locale} path='/'>
        <PlayerSearch variant='header' locale={locale} />
      </SiteHeader>
      <main
        aria-busy
        className='relative z-[1] mx-auto grid max-w-[1344px] grid-cols-1 gap-4 px-4 pt-9 pb-[72px] sm:px-8 min-[1001px]:grid-cols-12'
      >
        <div className='tile h-[420px] rounded-card motion-safe:animate-pulse min-[1001px]:col-span-5' />
        <LadderSkeleton label={t.ladder.loading} />
      </main>
    </>
  );
}
