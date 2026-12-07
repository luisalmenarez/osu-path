import { redirect } from 'next/navigation';

import { playerPath, ROUTES } from '@/config/routes';
import { playerQuerySchema } from '@/features/profile/schema';
import { DEFAULT_LOCALE, isLocale, localePath } from '@/lib/i18n/locales';

/** Where the search form lands: on to the player's profile, or back to the search. */
export default async function PlayerSearchPage({ params, searchParams }: PageProps<'/[lang]/u'>) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const { usuario } = await searchParams;
  const query = playerQuerySchema.safeParse(Array.isArray(usuario) ? usuario[0] : usuario);
  redirect(localePath(locale, query.success ? playerPath(query.data) : ROUTES.search));
}
