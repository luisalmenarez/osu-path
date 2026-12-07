import type { Metadata } from 'next';
import { Suspense } from 'react';

import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { playerPath } from '@/config/routes';
import { PlayerProfileView } from '@/features/profile/components/PlayerProfileView';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';
import { MapLists, MapListsSkeleton } from '@/features/recommendations/components/MapLists';
import { listsInput } from '@/features/recommendations/load-lists';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { DEFAULT_LOCALE, isLocale, localePath, LOCALES } from '@/lib/i18n/locales';

/** The title and description the link shows when it is shared; the image is opengraph-image.tsx. */
export async function generateMetadata({
  params,
}: PageProps<'/[lang]/u/[username]'>): Promise<Metadata> {
  const { lang, username } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const { t, f } = getDictionary(locale);
  const query = playerParamSchema.safeParse(username);
  const result = query.success ? await getPlayerProfile(query.data) : null;
  if (result?.status !== 'ok') return { title: t.player.fallbackTitle };
  const { player, profile } = result;
  const style = t.style[profile.style.kind];
  const title = `${player.username} · ${style}`;
  const description = t.player.metaDescription(style, f.pp(player.pp));
  const path = playerPath(player.username);
  return {
    title,
    description,
    alternates: {
      canonical: localePath(locale, path),
      languages: Object.fromEntries(LOCALES.map((l) => [l, localePath(l, path)])),
    },
    openGraph: { title, description },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function PlayerPage({ params }: PageProps<'/[lang]/u/[username]'>) {
  const { lang, username } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const messages = getDictionary(locale);
  const query = playerParamSchema.safeParse(username);
  const result = query.success
    ? await getPlayerProfile(query.data)
    : { status: 'not-found' as const };
  return (
    <>
      <SiteHeader locale={locale} path={playerPath(query.success ? query.data : username)}>
        <PlayerSearch variant='header' locale={locale} />
      </SiteHeader>
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-12 px-4 pt-9 pb-[72px] sm:px-8'>
        <PlayerProfileView result={result} messages={messages} />
        {/* The profile first; the lists take longer and stream in after it. */}
        {result.status === 'ok' ? (
          <Suspense fallback={<MapListsSkeleton messages={messages} />}>
            <MapLists
              username={result.player.username}
              input={listsInput(result.player, result.profile)}
              messages={messages}
            />
          </Suspense>
        ) : null}
      </main>
    </>
  );
}
