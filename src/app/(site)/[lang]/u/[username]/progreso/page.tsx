import { CloudOff, DatabaseZap } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Breadcrumbs } from '@/components/layouts/site/Breadcrumbs';
import { PlayerTabs } from '@/components/layouts/site/PlayerTabs';
import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { StateTile } from '@/components/shared/StateTile';
import { playerPath, playerProgressPath } from '@/config/routes';
import { getLadder } from '@/features/ladder/ladder-data';
import { getMe } from '@/features/me/me-data';
import { PlayerProfileView } from '@/features/profile/components/PlayerProfileView';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { getPlayerProfile, type PlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';
import { ProgressCharts } from '@/features/progress/components/ProgressCharts';
import { ProgressFilters } from '@/features/progress/components/ProgressFilters';
import { ProgressStats } from '@/features/progress/components/ProgressStats';
import { getHistory, progressToday } from '@/features/progress/progress-data';
import {
  type Day,
  inRange,
  liveDay,
  type Range,
  RANGES,
  type RankScope,
  rankScope,
  withToday,
} from '@/features/progress/rules';
import { rangeParamSchema, rankScopeParamSchema } from '@/features/progress/schema';
import { getDictionary, type Messages } from '@/lib/i18n/dictionaries';
import { DEFAULT_LOCALE, isLocale, localePath, LOCALES } from '@/lib/i18n/locales';

type Player = Extract<PlayerProfile, { status: 'ok' }>['player'];

const DEFAULT_RANGE: Range = '30d';

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/u/[username]/progreso'>): Promise<Metadata> {
  const { lang, username } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const { t } = getDictionary(locale);
  const query = playerParamSchema.safeParse(username);
  const result = query.success ? await getPlayerProfile(query.data) : null;
  if (result?.status !== 'ok') return { title: t.player.fallbackTitle };
  const { username: name } = result.player;
  const path = playerProgressPath(name);
  return {
    title: t.progress.title(name),
    description: t.progress.description(name),
    alternates: {
      canonical: localePath(locale, path),
      languages: Object.fromEntries(LOCALES.map((l) => [l, localePath(l, path)])),
    },
  };
}

/**
 * The charts with the realistic goal of "Cercanos y meta" (osu!path 022), composed here from the
 * two features. Its ranking pages are the nearby page's, cached a day; while they load, the
 * charts show without the goal line.
 */
async function ChartsWithGoal(
  props: Omit<Parameters<typeof ProgressCharts>[0], 'goal'> & {
    player: Player;
    countryRank: number;
  },
) {
  const { player, countryRank, ...charts } = props;
  const ladder = await getLadder({
    userId: player.id,
    countryCode: player.countryCode,
    countryRank,
    pp: player.pp,
    goal: 'realistic',
  });
  return <ProgressCharts {...charts} goal={ladder.status === 'ok' ? ladder.goal : null} />;
}

function Progress({
  player,
  history,
  range,
  asked,
  isMe,
  messages,
}: {
  player: Player;
  history: Day[];
  range: Range;
  asked: RankScope | undefined;
  isMe: boolean;
  messages: Messages;
}) {
  const { t, f, locale } = messages;
  const today = progressToday();
  // Today's live reading when the day's snapshot isn't stored yet (it is, after this response).
  const days = withToday(history, liveDay(today, player));
  const shown = inRange(days, range, today);
  const scope = rankScope(shown, asked);
  const country = f.country(player.countryCode);
  const path = localePath(locale, playerProgressPath(player.username));
  const href = (next: { range: Range; scope: RankScope | undefined }) => {
    const query = new URLSearchParams();
    if (next.range !== DEFAULT_RANGE) query.set('rango', next.range);
    if (next.scope) query.set('puesto', next.scope === 'country' ? 'pais' : 'global');
    return query.size > 0 ? `${path}?${query}` : path;
  };
  const seededUntil = days.filter((day) => day.pp === null && day.globalRank !== null).at(-1);
  const countryRank = player.country_rank ?? null;
  const charts = { days: shown, range, scope, today, country, messages };
  return (
    <>
      <div className='flex flex-col gap-2'>
        <h1 className='m-0 text-[34px] leading-tight font-bold break-words sm:text-[44px]'>
          {t.progress.heading(player.username)}
        </h1>
        <p className='m-0 text-muted-foreground'>{t.progress.intro}</p>
      </div>
      <ProgressStats history={days} today={today} country={country} messages={messages} />
      <div className='flex flex-col gap-4'>
        <ProgressFilters
          range={{
            label: t.progress.range.label,
            options: (Object.keys(RANGES) as Range[]).map((key) => ({
              key,
              label: t.progress.range[key],
              href: href({ range: key, scope: asked }),
              current: key === range,
            })),
          }}
          scope={{
            label: t.progress.scope.label,
            options: (['country', 'global'] as const).map((key) => ({
              key,
              label:
                key === 'country' ? t.progress.scope.country(country) : t.progress.scope.global,
              href: href({ range, scope: key }),
              current: key === scope,
            })),
          }}
        />
        {countryRank && countryRank > 1 ? (
          <Suspense fallback={<ProgressCharts {...charts} goal={null} />}>
            <ChartsWithGoal {...charts} player={player} countryRank={countryRank} />
          </Suspense>
        ) : (
          <ProgressCharts {...charts} goal={null} />
        )}
        <div className='flex flex-col gap-1 text-sm text-muted-foreground'>
          {seededUntil ? <p className='m-0'>{t.progress.seeded(f.day(seededUntil.day))}</p> : null}
          {isMe ? null : <p className='m-0'>{t.progress.howItWorks(player.username)}</p>}
        </div>
      </div>
    </>
  );
}

export default async function ProgressPage({
  params,
  searchParams,
}: PageProps<'/[lang]/u/[username]/progreso'>) {
  const { lang, username } = await params;
  const { rango, puesto } = await searchParams;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const messages = getDictionary(locale);
  const { t } = messages;
  const query = playerParamSchema.safeParse(username);
  const [result, me] = await Promise.all([
    query.success ? getPlayerProfile(query.data) : { status: 'not-found' as const },
    getMe(),
  ]);
  const name =
    result.status === 'ok' || result.status === 'few-scores'
      ? result.player.username
      : query.success
        ? query.data
        : username;
  const history = result.status === 'ok' ? await getHistory(result.player.id) : null;
  const range = rangeParamSchema.safeParse(rango);
  const asked = rankScopeParamSchema.safeParse(puesto);

  return (
    <>
      <SiteHeader locale={locale} path={playerProgressPath(query.success ? query.data : username)}>
        <PlayerSearch variant='header' locale={locale} />
      </SiteHeader>
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-8 px-4 pt-6 pb-[72px] sm:px-8'>
        <div className='flex flex-col gap-4'>
          <Breadcrumbs
            locale={locale}
            trail={[
              { label: name, href: localePath(locale, playerPath(name)) },
              { label: t.nav.progress, href: localePath(locale, playerProgressPath(name)) },
            ]}
          />
          {result.status === 'ok' ? (
            <PlayerTabs locale={locale} name={name} current='progress' />
          ) : null}
        </div>
        {result.status !== 'ok' ? (
          <PlayerProfileView result={result} messages={messages} />
        ) : history?.status === 'ok' ? (
          <Progress
            player={result.player}
            history={history.days}
            range={range.success ? range.data : DEFAULT_RANGE}
            asked={asked.success ? asked.data : undefined}
            isMe={me?.id === result.player.id}
            messages={messages}
          />
        ) : history?.status === 'unavailable' ? (
          <StateTile icon={CloudOff} title={t.progress.unavailable.title}>
            {t.progress.unavailable.text}
          </StateTile>
        ) : (
          <StateTile icon={DatabaseZap} title={t.progress.off.title}>
            {t.progress.off.text}
          </StateTile>
        )}
      </main>
    </>
  );
}
