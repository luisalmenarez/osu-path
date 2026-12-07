import { redirect } from 'next/navigation';

import { playerPath, ROUTES } from '@/config/routes';
import { playerQuerySchema } from '@/features/profile/schema';

/** Where the search form lands: on to the player's profile, or back to the search. */
export default async function PlayerSearchPage({ searchParams }: PageProps<'/u'>) {
  const { usuario } = await searchParams;
  const query = playerQuerySchema.safeParse(Array.isArray(usuario) ? usuario[0] : usuario);
  redirect(query.success ? playerPath(query.data) : ROUTES.search);
}
