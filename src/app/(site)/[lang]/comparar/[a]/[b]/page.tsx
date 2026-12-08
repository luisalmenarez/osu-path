import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Breadcrumbs } from '@/components/layouts/site/Breadcrumbs';
import { PlayerTabs } from '@/components/layouts/site/PlayerTabs';
import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { comparePath, ROUTES } from '@/config/routes';
import { practiceSlot } from '@/features/practice/components/practice-slot';
import { getPracticeContext } from '@/features/practice/practice-data';
import { CompareSearch } from '@/features/profile/components/CompareSearch';
import { CompareState } from '@/features/profile/components/CompareState';
import { CompareView } from '@/features/profile/components/CompareView';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';
import { MapListsSkeleton } from '@/features/recommendations/components/MapLists';
import { RivalMaps } from '@/features/recommendations/components/RivalMaps';
import { getDictionary } from '@/lib/i18n/dictionaries';
import {
  alternatesFor,
  DEFAULT_LOCALE,
  isLocale,
  type Locale,
  localePath,
} from '@/lib/i18n/locales';

/** Both players from the address, each with their profile (cached: the metadata asks too). */
async function loadPlayers(a: string, b: string) {
  const load = async (segment: string) => {
    const query = playerParamSchema.safeParse(segment);
    return {
      name: query.success ? query.data : segment,
      result: query.success
        ? await getPlayerProfile(query.data)
        : ({ status: 'not-found' } as const),
    };
  };
  return Promise.all([load(a), load(b)]);
}

// Search engines skip the comparisons (osu!path 036); the profiles stay indexed.
const robots = { index: false, follow: true };

const localeOf = (lang: string): Locale => (isLocale(lang) ? lang : DEFAULT_LOCALE);

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/comparar/[a]/[b]'>): Promise<Metadata> {
  const { lang, a, b } = await params;
  const locale = localeOf(lang);
  const { t } = getDictionary(locale);
  const [first, second] = await loadPlayers(a, b);
  if (first.result.status !== 'ok' || second.result.status !== 'ok') {
    return { title: t.compare.fallbackTitle, robots };
  }
  const names = [first.result.player.username, second.result.player.username] as const;
  const title = t.compare.title(...names);
  const description = t.compare.metaDescription(...names);
  const path = comparePath(...names);
  return {
    title,
    description,
    alternates: alternatesFor(locale, path),
    robots,
    openGraph: { title, description },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function ComparePage({ params }: PageProps<'/[lang]/comparar/[a]/[b]'>) {
  const { lang, a, b } = await params;
  const locale = localeOf(lang);
  const messages = getDictionary(locale);
  const [players, practiceContext] = await Promise.all([loadPlayers(a, b), getPracticeContext()]);
  const [first, second] = players;
  const [one, two] = [first.result, second.result];
  // The names osu! gives once found; what was typed until then.
  const [nameA, nameB] = players.map(({ name, result }) =>
    result.status === 'ok' || result.status === 'few-scores' ? result.player.username : name,
  ) as [string, string];
  return (
    <>
      <SiteHeader locale={locale} path={comparePath(first.name, second.name)}>
        <PlayerSearch variant='header' locale={locale} />
      </SiteHeader>
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-12 px-4 pt-6 pb-[72px] sm:px-8'>
        <div className='flex flex-col gap-4'>
          <Breadcrumbs
            locale={locale}
            trail={[
              { label: messages.t.nav.compare, href: localePath(locale, ROUTES.compare) },
              {
                label: messages.t.compare.title(nameA, nameB),
                href: localePath(locale, comparePath(nameA, nameB)),
              },
            ]}
          />
          {/* The first player's pages: the comparison is one of them. */}
          {one.status === 'ok' ? (
            <PlayerTabs locale={locale} name={nameA} current='compare' />
          ) : null}
        </div>
        {one.status !== 'ok' || two.status !== 'ok' || one.player.id === two.player.id ? (
          <>
            <CompareState players={players} messages={messages} />
            <div className='flex justify-center'>
              <CompareSearch messages={messages} />
            </div>
          </>
        ) : (
          <>
            <CompareView first={one} second={two} messages={messages} />
            {/* The cards first; the maps read the first player's most played and stream in after. */}
            <Suspense
              fallback={
                <MapListsSkeleton
                  messages={messages}
                  title={messages.t.compare.maps.title(one.player.username, two.player.username)}
                  text={messages.t.compare.maps.loading(one.player.username)}
                />
              }
            >
              <RivalMaps
                player={{
                  userId: one.player.id,
                  name: one.player.username,
                  comfort: one.profile.comfort,
                }}
                rival={two.player.username}
                plays={two.topPlays}
                messages={messages}
                practice={practiceSlot(practiceContext)}
              />
            </Suspense>
          </>
        )}
      </main>
    </>
  );
}
