import { CloudOff, Crown, UserRoundX } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Breadcrumbs } from '@/components/layouts/site/Breadcrumbs';
import { PlayerTabs } from '@/components/layouts/site/PlayerTabs';
import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { StateTile } from '@/components/shared/StateTile';
import { playerNearbyPath, playerPath } from '@/config/routes';
import { LadderSkeleton } from '@/features/ladder/components/LadderSkeleton';
import { LadderView } from '@/features/ladder/components/LadderView';
import type { Neighbor } from '@/features/ladder/components/NeighborList';
import { PlaceCard } from '@/features/ladder/components/PlaceCard';
import { getLadder } from '@/features/ladder/ladder-data';
import { goalChoices, validGoal } from '@/features/ladder/rules';
import { goalParamSchema } from '@/features/ladder/schema';
import { PlayerProfileView } from '@/features/profile/components/PlayerProfileView';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { getPlayerProfile, type PlayerProfile } from '@/features/profile/profile-data';
import { topSummary } from '@/features/profile/rules';
import { playerParamSchema } from '@/features/profile/schema';
import { getDictionary, type Messages } from '@/lib/i18n/dictionaries';
import { DEFAULT_LOCALE, isLocale, localePath, LOCALES } from '@/lib/i18n/locales';

type Player = Extract<PlayerProfile, { status: 'ok' }>['player'];

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/u/[username]/cercanos'>): Promise<Metadata> {
  const { lang, username } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const { t, f } = getDictionary(locale);
  const query = playerParamSchema.safeParse(username);
  const result = query.success ? await getPlayerProfile(query.data) : null;
  if (result?.status !== 'ok') return { title: t.player.fallbackTitle };
  const { player } = result;
  const path = playerNearbyPath(player.username);
  return {
    title: t.ladder.title(player.username),
    description: t.ladder.description(player.username, f.country(player.countryCode)),
    alternates: {
      canonical: localePath(locale, path),
      languages: Object.fromEntries(LOCALES.map((l) => [l, localePath(l, path)])),
    },
  };
}

/**
 * The goal, the simulator and the nearby players, composed here from the two features: the ladder
 * reads the ranking and the tops, the profile's rules read each top's style and radar.
 */
async function Ladder({
  player,
  countryRank,
  goal,
  messages,
}: {
  player: Player;
  countryRank: number;
  goal: number | 'realistic';
  messages: Messages;
}) {
  const { t, f, locale } = messages;
  const ladder = await getLadder({
    userId: player.id,
    countryCode: player.countryCode,
    countryRank,
    pp: player.pp,
    goal,
  });
  if (ladder.status === 'unavailable') {
    return (
      <div className='min-[1001px]:col-span-7'>
        <StateTile icon={CloudOff} title={t.ladder.unavailable.title}>
          {t.ladder.unavailable.text}
        </StateTile>
      </div>
    );
  }
  const neighbors: Neighbor[] = ladder.neighbors.map(({ scores, ...neighbor }) => ({
    ...neighbor,
    avatarUrl: `https://a.ppy.sh/${neighbor.id}`,
    href: localePath(locale, playerPath(neighbor.username)),
    summary: topSummary(scores),
  }));
  const self: Neighbor = {
    id: player.id,
    username: player.username,
    rank: countryRank,
    pp: player.pp,
    avatarUrl: player.avatarUrl,
    href: localePath(locale, playerPath(player.username)),
    summary: topSummary(ladder.ownScores),
  };
  return (
    <LadderView
      self={self}
      countryRank={countryRank}
      country={f.country(player.countryCode)}
      goal={ladder.goal}
      choices={goalChoices(countryRank)}
      neighbors={neighbors}
      pps={ladder.ownScores.map((score) => score.pp ?? 0)}
      anchors={ladder.anchors}
      path={localePath(locale, playerNearbyPath(player.username))}
      messages={messages}
    />
  );
}

export default async function NearbyPage({
  params,
  searchParams,
}: PageProps<'/[lang]/u/[username]/cercanos'>) {
  const { lang, username } = await params;
  const { meta } = await searchParams;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const messages = getDictionary(locale);
  const { t, f } = messages;
  const query = playerParamSchema.safeParse(username);
  const result = query.success
    ? await getPlayerProfile(query.data)
    : { status: 'not-found' as const };
  const name =
    result.status === 'ok' || result.status === 'few-scores'
      ? result.player.username
      : query.success
        ? query.data
        : username;
  const countryRank = result.status === 'ok' ? (result.player.country_rank ?? null) : null;
  const asked = goalParamSchema.safeParse(meta);
  // Without a goal in the URL (or with one that isn't above the player), the realistic one.
  const goal =
    countryRank && countryRank > 1
      ? (validGoal(asked.success ? asked.data : undefined, countryRank) ?? 'realistic')
      : null;

  return (
    <>
      <SiteHeader locale={locale} path={playerNearbyPath(query.success ? query.data : username)}>
        <PlayerSearch variant='header' locale={locale} />
      </SiteHeader>
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-12 px-4 pt-6 pb-[72px] sm:px-8'>
        <div className='flex flex-col gap-4'>
          <Breadcrumbs
            locale={locale}
            trail={[
              { label: name, href: localePath(locale, playerPath(name)) },
              { label: t.nav.nearby, href: localePath(locale, playerNearbyPath(name)) },
            ]}
          />
          {result.status === 'ok' ? (
            <PlayerTabs locale={locale} name={name} current='nearby' />
          ) : null}
        </div>
        {result.status === 'ok' ? (
          <div className='grid grid-cols-1 gap-4 min-[1001px]:grid-cols-12'>
            <PlaceCard
              player={{ ...result.player, countryRank }}
              country={f.country(result.player.countryCode)}
              messages={messages}
            />
            {countryRank && goal ? (
              <Suspense key={goal} fallback={<LadderSkeleton label={t.ladder.loading} />}>
                <Ladder
                  player={result.player}
                  countryRank={countryRank}
                  goal={goal}
                  messages={messages}
                />
              </Suspense>
            ) : (
              <div className='min-[1001px]:col-span-7'>
                {countryRank ? (
                  <StateTile icon={Crown} title={t.ladder.first.title}>
                    {t.ladder.first.text}
                  </StateTile>
                ) : (
                  <StateTile icon={UserRoundX} title={t.ladder.noRank.title}>
                    {t.ladder.noRank.text}
                  </StateTile>
                )}
              </div>
            )}
          </div>
        ) : (
          <PlayerProfileView result={result} messages={messages} />
        )}
      </main>
    </>
  );
}
