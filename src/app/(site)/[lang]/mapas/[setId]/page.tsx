import { CloudOff, ExternalLink, MapPinOff } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';

import { Breadcrumbs } from '@/components/layouts/site/Breadcrumbs';
import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { CoverArt } from '@/components/shared/CoverArt';
import { NewTabLink } from '@/components/shared/NewTabLink';
import { StateTile } from '@/components/shared/StateTile';
import { mapPath, playerPath, ROUTES } from '@/config/routes';
import { MapRadar } from '@/features/maps/components/MapRadar';
import { getMapSet } from '@/features/maps/maps-data';
import { mapAxes, modList, setDifficulties } from '@/features/maps/rules';
import { selectionSchema, setParamSchema } from '@/features/maps/schema';
import { practiceSlot } from '@/features/practice/components/practice-slot';
import { getPracticeContext } from '@/features/practice/practice-data';
import { DownloadButton } from '@/features/recommendations/components/DownloadButton';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { alternatesFor, DEFAULT_LOCALE, isLocale, localePath } from '@/lib/i18n/locales';
import { cn } from '@/lib/utils';

const eyebrow =
  'm-0 font-sans text-xs font-extrabold tracking-[.08em] text-muted-foreground uppercase';
const focus = 'focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none';
const rise = (delay: number): CSSProperties => ({ animationDelay: `${delay}s` });
const osuLink = (setId: number, beatmapId?: number) =>
  `https://osu.ppy.sh/beatmapsets/${setId}${beatmapId ? `#osu/${beatmapId}` : ''}`;

async function load(params: PageProps<'/[lang]/mapas/[setId]'>['params']) {
  const { lang, setId } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const id = setParamSchema.safeParse(setId);
  return {
    locale,
    id: id.success ? id.data : null,
    set: id.success ? await getMapSet(id.data) : null,
  };
}

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/mapas/[setId]'>): Promise<Metadata> {
  const { locale, set } = await load(params);
  const { t } = getDictionary(locale);
  const first = set?.status === 'ok' ? set.maps[0] : undefined;
  if (!first) return { title: t.map.fallbackTitle };
  const versions = new Set(set?.status === 'ok' ? set.maps.map((m) => m.version) : []).size;
  // ?b=&m= only opens a difficulty: the canonical is the set.
  return {
    title: `${first.title} · ${first.artist}`,
    description: t.map.metaDescription(first.title, first.artist, first.creator, versions),
    alternates: alternatesFor(locale, mapPath(first.setId)),
  };
}

/** A beatmap set of the catalog (docs/decisions.md, osu!path 024). */
export default async function MapPage({
  params,
  searchParams,
}: PageProps<'/[lang]/mapas/[setId]'>) {
  const { locale, id, set } = await load(params);
  const { t, f } = getDictionary(locale);
  const first = set?.status === 'ok' ? set.maps[0] : undefined;
  const maps = { label: t.maps.nav, href: localePath(locale, ROUTES.maps) };
  const trail = id
    ? [maps, { label: first?.title ?? t.map.fallbackTitle, href: localePath(locale, mapPath(id)) }]
    : [maps];
  const shell = (children: ReactNode) => (
    <>
      <SiteHeader locale={locale} path={id ? mapPath(id) : ROUTES.maps} />
      <main className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-6 px-4 pt-6 pb-[72px] sm:px-8'>
        <Breadcrumbs locale={locale} trail={trail} />
        {children}
      </main>
    </>
  );

  if (set?.status === 'unavailable') {
    return shell(
      <StateTile icon={CloudOff} title={t.maps.unavailable.title}>
        {t.maps.unavailable.text}
      </StateTile>,
    );
  }
  if (!id || !set || set.maps.length === 0) {
    return shell(
      <StateTile icon={MapPinOff} title={t.map.notFound.title}>
        {t.map.notFound.text}{' '}
        {id ? (
          <NewTabLink
            href={osuLink(id)}
            newTab={t.site.newTab}
            className='inline-flex items-center gap-1 font-extrabold text-primary'
          >
            {t.map.openInOsu}
            <ExternalLink aria-hidden className='size-3.5' />
          </NewTabLink>
        ) : null}
      </StateTile>,
    );
  }

  const { difficulties, selected } = setDifficulties(
    set.maps,
    selectionSchema.parse(await searchParams),
  );
  const m = selected!;
  const practice = practiceSlot(await getPracticeContext(), { large: true });
  const axes = mapAxes(m);
  const [aim = '', speed = ''] = f.shares([axes.aim, axes.speed]);
  const radarValues = { aim, speed, bpm: f.integer(m.bpm), length: f.duration(m.length) };
  const versions = new Map(set.maps.map((map) => [map.beatmapId, map.version]));
  const stats = [
    [t.map.stars, f.stars(m.stars)],
    [t.maps.bpm, f.integer(m.bpm)],
    [t.maps.length, f.duration(m.length)],
    [t.map.pp, m.pp === null ? '—' : f.pp(m.pp)],
  ];

  return shell(
    <>
      <section className='relative isolate flex min-h-[300px] animate-rise items-end overflow-hidden rounded-[28px] border border-scrim-line bg-art shadow-[var(--tile-shadow),0_40px_100px_-40px_var(--glow-primary)] sm:min-h-[380px]'>
        <div className='absolute inset-0 -z-10'>
          <CoverArt setId={m.setId} index={0} wide />
        </div>
        <div className='absolute inset-0 -z-10 bg-[linear-gradient(0deg,var(--art)_8%,var(--scrim)_55%,transparent)]' />
        <div className='flex w-full flex-wrap items-end justify-between gap-5 p-6 sm:p-10'>
          <div className='flex min-w-0 flex-col gap-2 text-art-ink'>
            <h1 className='m-0 text-[clamp(32px,6vw,56px)] leading-[1.04] font-bold text-balance [overflow-wrap:anywhere] [text-shadow:0_4px_30px_var(--scrim)]'>
              {m.title}
            </h1>
            <p className='m-0 text-lg font-bold'>{t.map.by(m.artist)}</p>
            {m.creator ? (
              <p className='m-0 text-sm font-semibold opacity-85'>
                {t.map.mappedBy} <span className='font-extrabold'>{m.creator}</span>
              </p>
            ) : null}
          </div>
          <div className='flex flex-wrap items-center gap-3'>
            {practice(m)}
            <DownloadButton setId={m.setId} title={m.title} className='min-h-12 px-5 text-[15px]' />
            <NewTabLink
              href={osuLink(m.setId, m.beatmapId)}
              newTab={t.site.newTab}
              className={cn(
                'inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 text-[16px] font-extrabold text-primary-foreground no-underline shadow-[0_10px_30px_-10px_var(--glow-primary)]',
                focus,
              )}
            >
              {t.map.openInOsu}
              <ExternalLink aria-hidden className='size-4' />
            </NewTabLink>
          </div>
        </div>
      </section>

      <div className='grid gap-4 min-[1001px]:grid-cols-12'>
        <section
          aria-labelledby='dificultades'
          className='tile flex animate-rise flex-col gap-5 p-6 min-[1001px]:col-span-7'
          style={rise(0.08)}
        >
          <h2 id='dificultades' className={eyebrow}>
            {t.map.difficulties}
          </h2>
          <ul className='m-0 flex list-none flex-col gap-3 p-0'>
            {difficulties.map((rows) => (
              <li
                key={rows[0]!.beatmapId}
                className='flex flex-col gap-2.5 rounded-[18px] border border-border bg-muted p-4 sm:flex-row sm:items-center sm:justify-between'
              >
                <span className='min-w-0 truncate font-heading text-lg font-semibold'>
                  {rows[0]!.version}
                </span>
                <span className='flex flex-wrap gap-2'>
                  {rows.map((row) => {
                    const current = row === m;
                    const mods = modList(row.mods).join(' ') || 'NM';
                    return (
                      <Link
                        key={row.mods}
                        href={localePath(
                          locale,
                          mapPath(row.setId, { id: row.beatmapId, mods: row.mods }),
                        )}
                        scroll={false}
                        aria-current={current ? 'true' : undefined}
                        className={cn(
                          'inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-extrabold no-underline',
                          current
                            ? 'border-transparent bg-primary text-primary-foreground shadow-[0_8px_24px_-10px_var(--glow-primary)]'
                            : 'border-border bg-card text-foreground hover:border-primary',
                          focus,
                        )}
                      >
                        {mods}{' '}
                        <span className={current ? undefined : 'text-highlight'}>
                          {f.stars(row.stars)}
                        </span>
                        <span className='sr-only'> {t.map.withMods}</span>
                      </Link>
                    );
                  })}
                </span>
              </li>
            ))}
          </ul>
          <dl className='m-0 grid grid-cols-2 gap-2.5 sm:grid-cols-4'>
            {stats.map(([label, value]) => (
              <div key={label} className='rounded-2xl bg-muted px-3.5 py-3'>
                <dt className='text-xs font-bold text-muted-foreground'>{label}</dt>
                <dd className='m-0 font-heading text-[22px] font-bold'>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section
          aria-labelledby='radar'
          className='tile flex animate-rise flex-col gap-2 p-6 shadow-[var(--tile-shadow),0_40px_100px_-50px_var(--glow-highlight)] min-[1001px]:col-span-5'
          style={rise(0.14)}
        >
          <h2 id='radar' className={eyebrow}>
            {t.map.radar}
          </h2>
          <p className='m-0 text-sm font-bold text-highlight'>
            {m.version} · {modList(m.mods).join(' ') || 'NM'}
          </p>
          <MapRadar
            axes={axes}
            labels={t.map.radarAxes}
            values={radarValues}
            description={t.map.radarDescription(radarValues)}
          />
        </section>
      </div>

      <section
        aria-labelledby='tops'
        className='tile flex animate-rise flex-col gap-4 p-6'
        style={rise(0.2)}
      >
        <div className='flex flex-col gap-1'>
          <h2 id='tops' className='m-0 text-[26px] font-semibold'>
            {t.map.tops}
          </h2>
          <p className='m-0 text-muted-foreground'>{t.map.topsText}</p>
        </div>
        {set.tops.length === 0 ? (
          <p className='m-0 text-muted-foreground'>{t.map.topsEmpty}</p>
        ) : (
          <ol className='m-0 grid list-none gap-2 p-0 min-[700px]:grid-cols-2'>
            {set.tops.map((top, index) => (
              <li
                key={`${top.beatmapId}:${top.mods}:${top.userId}`}
                className='flex min-h-14 items-center gap-3 rounded-[18px] bg-muted px-4 py-2'
              >
                <span className='w-7 shrink-0 font-heading text-lg font-bold text-muted-foreground'>
                  {index + 1}
                </span>
                <span className='flex min-w-0 flex-1 flex-col'>
                  <Link
                    href={localePath(locale, playerPath(top.username))}
                    prefetch={false}
                    className={cn(
                      'truncate rounded font-extrabold text-foreground hover:text-primary',
                      focus,
                    )}
                  >
                    {top.username}
                  </Link>
                  <span className='truncate text-xs font-bold text-muted-foreground'>
                    {versions.get(top.beatmapId)} · {modList(top.mods).join(' ') || 'NM'}
                  </span>
                </span>
                <span className='shrink-0 font-heading text-xl font-bold text-primary'>
                  {f.pp(top.pp)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>,
  );
}
