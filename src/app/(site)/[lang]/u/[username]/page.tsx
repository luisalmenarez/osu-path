import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Breadcrumbs } from '@/components/layouts/site/Breadcrumbs';
import { PlayerTabs } from '@/components/layouts/site/PlayerTabs';
import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { playerPath, playerProgressPath } from '@/config/routes';
import { ThisIsMe } from '@/features/me/components/ThisIsMe';
import { getMe } from '@/features/me/me-data';
import { practiceSlot } from '@/features/practice/components/practice-slot';
import { getPracticeContext } from '@/features/practice/practice-data';
import { PlayerProfileView } from '@/features/profile/components/PlayerProfileView';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';
import { WeekCard } from '@/features/progress/components/WeekCard';
import { getHistory, progressToday } from '@/features/progress/progress-data';
import { liveDay, withToday } from '@/features/progress/rules';
import { MapLists, MapListsSkeleton } from '@/features/recommendations/components/MapLists';
import { listsInput } from '@/features/recommendations/load-lists';
import { getDictionary, type Messages } from '@/lib/i18n/dictionaries';
import { DEFAULT_LOCALE, isLocale, localePath, LOCALES } from '@/lib/i18n/locales';

type Player = Extract<Awaited<ReturnType<typeof getPlayerProfile>>, { status: 'ok' }>['player'];

/** "Esta semana: +X pp, +Y puestos", leading to the progress; nothing without a history. */
async function Week({ player, messages }: { player: Player; messages: Messages }) {
  const history = await getHistory(player.id);
  if (history.status !== 'ok') return null;
  const today = progressToday();
  const days = withToday(history.days, liveDay(today, player));
  return (
    <WeekCard
      history={days}
      today={today}
      country={messages.f.country(player.countryCode)}
      href={localePath(messages.locale, playerProgressPath(player.username))}
      messages={messages}
    />
  );
}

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
  const [result, me, practiceContext] = await Promise.all([
    query.success ? getPlayerProfile(query.data) : { status: 'not-found' as const },
    getMe(),
    getPracticeContext(),
  ]);
  // The name osu! gives once the player is found; what was typed until then.
  const name =
    result.status === 'ok' || result.status === 'few-scores'
      ? result.player.username
      : query.success
        ? query.data
        : username;
  const { t } = messages;
  const thisIsMe =
    result.status === 'ok' ? (
      <ThisIsMe
        player={{ id: result.player.id, name: result.player.username }}
        me={me}
        labels={{ thisIsMe: t.me.thisIsMe, itsYou: t.me.itsYou }}
      />
    ) : null;
  return (
    <>
      <SiteHeader locale={locale} path={playerPath(query.success ? query.data : username)}>
        <PlayerSearch variant='header' locale={locale} />
      </SiteHeader>
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-12 px-4 pt-6 pb-[72px] sm:px-8'>
        <div className='flex flex-col gap-4'>
          <Breadcrumbs
            locale={locale}
            trail={[{ label: name, href: localePath(locale, playerPath(name)) }]}
          />
          {result.status === 'ok' ? (
            <PlayerTabs locale={locale} name={name} current='summary' />
          ) : null}
        </div>
        <PlayerProfileView
          result={result}
          messages={messages}
          cardAction={thisIsMe}
          progress={
            result.status === 'ok' ? (
              <Suspense fallback={null}>
                <Week player={result.player} messages={messages} />
              </Suspense>
            ) : null
          }
        />
        {/* The profile first; the lists take longer and stream in after it. */}
        {result.status === 'ok' ? (
          <Suspense fallback={<MapListsSkeleton messages={messages} />}>
            <MapLists
              username={result.player.username}
              input={listsInput(result.player, result.profile)}
              messages={messages}
              practice={practiceSlot(practiceContext, { claim: thisIsMe })}
            />
          </Suspense>
        ) : null}
      </main>
    </>
  );
}
