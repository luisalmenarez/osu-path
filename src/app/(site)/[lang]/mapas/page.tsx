import { CloudOff, Gauge, SearchX } from 'lucide-react';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { Suspense } from 'react';

import { Breadcrumbs } from '@/components/layouts/site/Breadcrumbs';
import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { StateTile } from '@/components/shared/StateTile';
import { mapPath, PLAYER_COOKIE, ROUTES } from '@/config/routes';
import { MapFilters } from '@/features/maps/components/MapFilters';
import { getCatalog } from '@/features/maps/maps-data';
import {
  type CatalogMap,
  exploreMaps,
  filtersQuery,
  levelFilters,
  modList,
} from '@/features/maps/rules';
import {
  type Filters,
  MOD_FILTERS,
  parseFilters,
  SKILL_FILTERS,
  SORTS,
} from '@/features/maps/schema';
import { getMe } from '@/features/me/me-data';
import { practiceSlot } from '@/features/practice/components/practice-slot';
import { getPracticeContext } from '@/features/practice/practice-data';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerQuerySchema } from '@/features/profile/schema';
import { MapCard } from '@/features/recommendations/components/MapCard';
import { duration } from '@/lib/format';
import { getDictionary, type Messages } from '@/lib/i18n/dictionaries';
import {
  alternatesFor,
  DEFAULT_LOCALE,
  isLocale,
  type Locale,
  localePath,
} from '@/lib/i18n/locales';
import { cn } from '@/lib/utils';

export async function generateMetadata({ params }: PageProps<'/[lang]/mapas'>): Promise<Metadata> {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const { t } = getDictionary(locale);
  // Filters change the list, not the page: every /mapas?… points at /mapas.
  return {
    title: t.maps.title,
    description: t.maps.description,
    alternates: alternatesFor(locale, ROUTES.maps),
  };
}

const pill =
  'inline-flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold no-underline focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none';

/**
 * "Para mi nivel": the comfort range of "mi perfil" (osu!path 026) or, without one, of the player
 * last searched for (src/proxy.ts keeps them in a cookie), as filters. Nothing until then;
 * streamed in, since a cold profile asks osu!.
 */
async function ForMyLevel({ locale, t }: { locale: Locale; t: Messages['t'] }) {
  const [me, jar] = await Promise.all([getMe(), cookies()]);
  const query = playerQuerySchema.safeParse(me?.name ?? jar.get(PLAYER_COOKIE)?.value);
  const result = query.success ? await getPlayerProfile(query.data) : null;
  if (result?.status !== 'ok') return null;
  const { comfort, style } = result.profile;
  const filters = levelFilters({ comfort, style: style.kind });
  return (
    <Link
      href={`${localePath(locale, ROUTES.maps)}${filtersQuery(filters)}`}
      scroll={false}
      className='gradient-border group flex min-h-11 items-center gap-3 rounded-full py-2 pr-5 pl-2 text-foreground no-underline shadow-[var(--tile-shadow),0_20px_60px_-24px_var(--glow-primary)] transition-transform duration-200 hover:-translate-y-[3px] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
    >
      <span className='grid size-10 place-items-center rounded-full bg-brand text-primary-foreground'>
        <Gauge aria-hidden className='size-5' />
      </span>
      <span className='flex flex-col'>
        <span className='font-heading text-lg leading-tight font-semibold'>
          {t.maps.forMyLevel}
        </span>
        <span className='text-xs font-bold text-muted-foreground'>
          {t.maps.levelOf(result.player.username)}
        </span>
      </span>
    </Link>
  );
}

/** The URL's filters as the form shows them: durations as m:ss. */
function formValues(f: Filters): Record<string, string> {
  return Object.fromEntries(
    Object.entries(f).flatMap(([key, value]) => {
      if (value === undefined || key === 'pagina' || (key === 'orden' && value === 'popular'))
        return [];
      return [[key, key.startsWith('dur-') ? duration(Number(value)) : String(value)]];
    }),
  );
}

export default async function MapsPage({ params, searchParams }: PageProps<'/[lang]/mapas'>) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const messages = getDictionary(locale);
  const { t, f } = messages;
  const filters = parseFilters(await searchParams);
  const [catalog, practiceContext] = await Promise.all([getCatalog(), getPracticeContext()]);
  const practice = practiceSlot(practiceContext);
  const base = localePath(locale, ROUTES.maps);
  const values = formValues(filters);
  const active = Object.keys(values).filter((key) => key !== 'orden').length;
  const sets = catalog.status === 'ok' ? new Set(catalog.maps.map((m) => m.setId)).size : 0;
  const found = catalog.status === 'ok' ? exploreMaps(catalog.maps, filters) : null;

  const card = (m: CatalogMap) => ({
    key: `${m.beatmapId}:${m.mods}`,
    setId: m.setId,
    href: localePath(locale, mapPath(m.setId, { id: m.beatmapId, mods: m.mods })),
    title: m.title,
    version: m.version,
    mods: modList(m.mods),
    stars: t.lists.withMods(f.stars(m.stars)),
    pp: m.pp === null ? '' : f.pp(m.pp),
    chip: m.tops > 0 ? t.lists.holders(m.tops) : undefined,
    practice: practice(m),
  });

  return (
    <>
      <SiteHeader locale={locale} path={ROUTES.maps} />
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-10 px-4 pt-6 pb-[72px] sm:px-8'>
        <Breadcrumbs locale={locale} trail={[{ label: t.maps.nav, href: base }]} />
        <section className='flex flex-wrap items-end justify-between gap-6'>
          <div className='flex max-w-[720px] animate-rise flex-col gap-4'>
            {sets > 0 ? (
              <span className='glass self-start rounded-full border border-border px-3.5 py-[7px] text-sm font-extrabold text-highlight'>
                {t.maps.measured(sets)}
              </span>
            ) : null}
            <h1 className='m-0 text-[clamp(40px,9vw,64px)] leading-[1.04] font-bold text-balance'>
              {t.maps.titleLead}
              <span className='text-gradient'>{t.maps.titleHighlight}</span>
            </h1>
            <p className='m-0 max-w-[600px] text-lg leading-normal text-muted-foreground'>
              {t.maps.intro}
            </p>
          </div>
          <Suspense fallback={null}>
            <ForMyLevel locale={locale} t={t} />
          </Suspense>
        </section>

        <div className='grid items-start gap-6 min-[1001px]:grid-cols-[300px_minmax(0,1fr)]'>
          <MapFilters
            action={base}
            values={values}
            active={active}
            mods={(['', ...MOD_FILTERS] as const).map((value) => ({
              value,
              label: t.maps.modOptions[value || 'all'],
            }))}
            skills={(['', ...SKILL_FILTERS] as const).map((value) => ({
              value,
              label: t.maps.skillOptions[value || 'all'],
            }))}
            labels={{
              filters: t.maps.filters,
              stars: t.maps.stars,
              bpm: t.maps.bpm,
              length: t.maps.length,
              from: t.maps.from,
              to: t.maps.to,
              lengthHint: t.maps.lengthHint,
              mods: t.maps.mods,
              skill: t.maps.skill,
              apply: t.maps.apply,
            }}
          />
          <section aria-labelledby='resultados' className='flex min-w-0 flex-col gap-5'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <h2 id='resultados' className='m-0 text-[28px] font-semibold'>
                <span className='sr-only'>{t.maps.results}: </span>
                {found ? t.maps.count(found.total) : t.maps.results}
              </h2>
              <nav
                aria-label={t.maps.sort}
                className='glass flex rounded-full border border-border p-1'
              >
                {SORTS.map((sort) => (
                  <Link
                    key={sort}
                    href={`${base}${filtersQuery({ ...filters, orden: sort, pagina: 1 })}`}
                    scroll={false}
                    aria-current={filters.orden === sort ? 'true' : undefined}
                    className={cn(
                      pill,
                      'min-h-10 px-3.5',
                      filters.orden === sort
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {t.maps.sortOptions[sort]}
                  </Link>
                ))}
              </nav>
            </div>
            {catalog.status === 'unavailable' ? (
              <StateTile icon={CloudOff} title={t.maps.unavailable.title}>
                {t.maps.unavailable.text}
              </StateTile>
            ) : found?.total === 0 ? (
              <StateTile icon={SearchX} title={t.maps.empty.title}>
                {t.maps.empty.text}{' '}
                <Link href={base} className='font-extrabold text-primary'>
                  {t.maps.clear}
                </Link>
              </StateTile>
            ) : (
              <ul
                aria-label={t.maps.results}
                className='m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-5 p-0'
              >
                {found?.maps.map((m, index) => (
                  <li
                    key={`${m.beatmapId}:${m.mods}`}
                    className='flex animate-rise flex-col [&>div]:flex-1'
                    style={{ animationDelay: `${Math.min(index % 48, 8) * 0.04}s` }}
                  >
                    <MapCard map={card(m)} index={index} />
                  </li>
                ))}
              </ul>
            )}
            {found && found.maps.length < found.total ? (
              <Link
                href={`${base}${filtersQuery({ ...filters, pagina: filters.pagina + 1 })}`}
                scroll={false}
                className={cn(
                  pill,
                  'glass self-center border border-border px-6 text-foreground hover:border-primary',
                )}
              >
                {t.maps.showMore}
              </Link>
            ) : null}
            {active > 0 && found?.total !== 0 ? (
              <Link href={base} className='self-center text-sm font-extrabold text-primary'>
                {t.maps.clear}
              </Link>
            ) : null}
          </section>
        </div>
      </main>
    </>
  );
}
