import { CloudOff, MonitorSmartphone, UserX } from 'lucide-react';
import type { Metadata } from 'next';

import { Breadcrumbs } from '@/components/layouts/site/Breadcrumbs';
import { PlayerTabs } from '@/components/layouts/site/PlayerTabs';
import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { StateTile } from '@/components/shared/StateTile';
import { playerPath, playerPracticePath } from '@/config/routes';
import { getMe } from '@/features/me/me-data';
import { getPracticePage } from '@/features/practice/practice-data';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { playerParamSchema } from '@/features/profile/schema';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { DEFAULT_LOCALE, isLocale, localePath, LOCALES } from '@/lib/i18n/locales';

import { PracticeSection } from './PracticeSection';

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/u/[username]/practica'>): Promise<Metadata> {
  const { lang, username } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const { t } = getDictionary(locale);
  const query = playerParamSchema.safeParse(username);
  const result = query.success ? await getPracticePage(query.data) : null;
  if (result?.status !== 'ok') return { title: t.player.fallbackTitle };
  const path = playerPracticePath(result.player.username);
  return {
    title: t.practice.title(result.player.username),
    description: t.practice.description(result.player.username),
    alternates: {
      canonical: localePath(locale, path),
      languages: Object.fromEntries(LOCALES.map((l) => [l, localePath(l, path)])),
    },
  };
}

/** A player's practice list: anyone sees it, only "mi perfil" changes it (osu!path 033). */
export default async function PracticePage({ params }: PageProps<'/[lang]/u/[username]/practica'>) {
  const { lang, username } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const messages = getDictionary(locale);
  const { t } = messages;
  const query = playerParamSchema.safeParse(username);
  const [result, me] = await Promise.all([
    query.success ? getPracticePage(query.data) : { status: 'not-found' as const },
    getMe(),
  ]);
  const name =
    result.status === 'ok' ? result.player.username : query.success ? query.data : username;
  const own = result.status === 'ok' && me?.id === result.player.id;

  return (
    <>
      <SiteHeader locale={locale} path={playerPracticePath(query.success ? query.data : username)}>
        <PlayerSearch variant='header' locale={locale} />
      </SiteHeader>
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-8 px-4 pt-6 pb-[72px] sm:px-8'>
        <div className='flex flex-col gap-4'>
          <Breadcrumbs
            locale={locale}
            trail={[
              { label: name, href: localePath(locale, playerPath(name)) },
              { label: t.nav.practice, href: localePath(locale, playerPracticePath(name)) },
            ]}
          />
          {result.status === 'ok' ? (
            <>
              <PlayerTabs locale={locale} name={name} current='practice' />
              <h1 className='m-0 text-[34px] leading-tight font-bold sm:text-[40px]'>
                {t.practice.title(name)}
              </h1>
              <p className='m-0 max-w-[72ch] text-muted-foreground'>{t.practice.intro}</p>
            </>
          ) : null}
        </div>
        {result.status === 'ok' ? (
          // Without a database the list lives in its owner's browser: nobody else can read it.
          result.list === null && !own ? (
            <StateTile icon={MonitorSmartphone} title={t.practice.elsewhere.title}>
              {t.practice.elsewhere.text(name)}
            </StateTile>
          ) : (
            <PracticeSection
              player={result.player}
              stored={result.list}
              plays={result.plays}
              topAccuracy={result.topAccuracy}
              editable={own}
            />
          )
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
