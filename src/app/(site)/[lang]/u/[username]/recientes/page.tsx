import { CloudOff, UserX } from 'lucide-react';
import type { Metadata } from 'next';

import { Breadcrumbs } from '@/components/layouts/site/Breadcrumbs';
import { PlayerTabs } from '@/components/layouts/site/PlayerTabs';
import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { StateTile } from '@/components/shared/StateTile';
import { playerPath, playerRecentPath } from '@/config/routes';
import { ThisIsMe } from '@/features/me/components/ThisIsMe';
import { getMe } from '@/features/me/me-data';
import { practiceSlot } from '@/features/practice/components/practice-slot';
import { getPracticeContext } from '@/features/practice/practice-data';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { RecentPlays } from '@/features/profile/components/RecentPlays';
import { getRecentPlays } from '@/features/profile/recent-data';
import { playerParamSchema } from '@/features/profile/schema';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { DEFAULT_LOCALE, isLocale, localePath, LOCALES } from '@/lib/i18n/locales';

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/u/[username]/recientes'>): Promise<Metadata> {
  const { lang, username } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const { t } = getDictionary(locale);
  const query = playerParamSchema.safeParse(username);
  const result = query.success ? await getRecentPlays(query.data) : null;
  if (result?.status !== 'ok') return { title: t.player.fallbackTitle };
  const path = playerRecentPath(result.player.username);
  return {
    title: t.recent.title(result.player.username),
    description: t.recent.description(result.player.username),
    alternates: {
      canonical: localePath(locale, path),
      languages: Object.fromEntries(LOCALES.map((l) => [l, localePath(l, path)])),
    },
  };
}

/** A player's last 24 hours: the session, "Para repetir" and every play (osu!path 030). */
export default async function RecentPage({ params }: PageProps<'/[lang]/u/[username]/recientes'>) {
  const { lang, username } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const messages = getDictionary(locale);
  const { t } = messages;
  const query = playerParamSchema.safeParse(username);
  const [result, me, practiceContext] = await Promise.all([
    query.success ? getRecentPlays(query.data) : { status: 'not-found' as const },
    getMe(),
    getPracticeContext(),
  ]);
  const name =
    result.status === 'ok' ? result.player.username : query.success ? query.data : username;

  return (
    <>
      <SiteHeader locale={locale} path={playerRecentPath(query.success ? query.data : username)}>
        <PlayerSearch variant='header' locale={locale} />
      </SiteHeader>
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-12 px-4 pt-6 pb-[72px] sm:px-8'>
        <div className='flex flex-col gap-4'>
          <Breadcrumbs
            locale={locale}
            trail={[
              { label: name, href: localePath(locale, playerPath(name)) },
              { label: t.nav.recent, href: localePath(locale, playerRecentPath(name)) },
            ]}
          />
          {result.status === 'ok' ? (
            <>
              <PlayerTabs locale={locale} name={name} current='recent' />
              <h1 className='m-0 text-[34px] leading-tight font-bold sm:text-[40px]'>
                {t.recent.title(name)}
              </h1>
            </>
          ) : null}
        </div>
        {result.status === 'ok' ? (
          <RecentPlays
            result={result}
            messages={messages}
            practice={practiceSlot(practiceContext, {
              claim: (
                <ThisIsMe
                  player={{ id: result.player.id, name: result.player.username }}
                  me={me}
                  labels={{ thisIsMe: t.me.thisIsMe, itsYou: t.me.itsYou }}
                />
              ),
            })}
          />
        ) : result.status === 'unavailable' ? (
          <StateTile icon={CloudOff} title={t.recent.unavailable.title}>
            {t.recent.unavailable.text}
          </StateTile>
        ) : (
          <StateTile icon={UserX} title={t.player.notFound.title}>
            {t.player.notFound.text}
          </StateTile>
        )}
      </main>
    </>
  );
}
