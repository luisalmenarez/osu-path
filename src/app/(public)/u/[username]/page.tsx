import Link from 'next/link';

import { ROUTES } from '@/config/routes';
import { PlayerProfileView } from '@/features/profile/components/PlayerProfileView';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';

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
    </main>
  );
}
