import Link from 'next/link';
import { Suspense } from 'react';

import { ROUTES } from '@/config/routes';
import { PlayerProfileView } from '@/features/profile/components/PlayerProfileView';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';
import { MapLists, MapListsSkeleton } from '@/features/recommendations/components/MapLists';

export default async function PlayerPage({ params }: PageProps<'/u/[username]'>) {
  const query = playerParamSchema.safeParse((await params).username);
  const result = query.success
    ? await getPlayerProfile(query.data)
    : { status: 'not-found' as const };
  return (
    <main className='mx-auto flex max-w-3xl flex-col gap-4 p-4'>
      <Link href={ROUTES.search} className='text-sm text-muted-foreground hover:text-foreground'>
        ← Buscar otro jugador
      </Link>
      <PlayerProfileView result={result} />
      {/* The profile first; the lists take longer and stream in after it. */}
      {result.status === 'ok' ? (
        <Suspense fallback={<MapListsSkeleton />}>
          <MapLists
            input={{
              userId: result.player.id,
              countryCode: result.player.countryCode,
              countryRank: result.player.country_rank,
              style: result.profile.style.kind,
              comfort: result.profile.comfort,
              ceilingStars: result.profile.ceiling.top10Stars,
            }}
          />
        </Suspense>
      ) : null}
    </main>
  );
}
