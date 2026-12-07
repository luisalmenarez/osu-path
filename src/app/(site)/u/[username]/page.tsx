import { Suspense } from 'react';

import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { PlayerProfileView } from '@/features/profile/components/PlayerProfileView';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';
import { MapLists, MapListsSkeleton } from '@/features/recommendations/components/MapLists';
import { listsInput } from '@/features/recommendations/load-lists';

export default async function PlayerPage({ params }: PageProps<'/u/[username]'>) {
  const query = playerParamSchema.safeParse((await params).username);
  const result = query.success
    ? await getPlayerProfile(query.data)
    : { status: 'not-found' as const };
  return (
    <>
      <SiteHeader>
        <PlayerSearch variant='header' />
      </SiteHeader>
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-12 px-4 pt-9 pb-[72px] sm:px-8'>
        <PlayerProfileView result={result} />
        {/* The profile first; the lists take longer and stream in after it. */}
        {result.status === 'ok' ? (
          <Suspense fallback={<MapListsSkeleton />}>
            <MapLists
              username={result.player.username}
              input={listsInput(result.player, result.profile)}
            />
          </Suspense>
        ) : null}
      </main>
    </>
  );
}
