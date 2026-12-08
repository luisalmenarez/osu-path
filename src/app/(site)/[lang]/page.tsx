import type { Metadata } from 'next';
import Link from 'next/link';

import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { PauseOffscreen } from '@/components/shared/PauseOffscreen';
import { playerPath, ROUTES } from '@/config/routes';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';
import { SkillsRadar } from '@/features/profile/components/SkillsRadar';
import { MapCard } from '@/features/recommendations/components/MapCard';
import { getDictionary, type Messages } from '@/lib/i18n/dictionaries';
import { alternatesFor, isLocale, localePath } from '@/lib/i18n/locales';

/** Profiles to try, by name only: the chips never call the API. */
const EXAMPLES = ['AlmeisZ', 'SCT_WyZN', 'WakaWakaEP'];

/** Fixed example data for the floating preview, drawn with the real components. */
const PREVIEW = {
  axes: {
    aim: 0.61,
    speed: 0.39,
    accuracy: 0.776,
    bpm: 0.521,
    stamina: 0.283,
    bpmValue: 193,
    lengthValue: 51,
  },
  map: {
    key: 'preview',
    setId: 0,
    title: 'Audrey',
    version: "Kyairie's Hard",
    mods: ['DT', 'HD'],
    stars: 5.02,
    refPp: 174,
  },
  player: { pp: 3137, country: 'CO', rank: 971, accuracy: 97.8 },
};

function Preview({ t, f, locale }: Messages) {
  const { map, player } = PREVIEW;
  return (
    // Decoration: hidden from assistive tech and inert, so its card link is never focused.
    <PauseOffscreen className='hidden min-[1080px]:block'>
      <div aria-hidden inert className='relative h-[560px]'>
        <div className='absolute top-1/2 left-1/2 -mt-[260px] -ml-[260px] size-[520px] opacity-50'>
          <svg width='520' height='520' viewBox='0 0 520 520' className='absolute inset-0'>
            <circle
              cx='260'
              cy='260'
              r='250'
              fill='none'
              stroke='var(--glow-primary)'
              strokeWidth='2'
            />
            <circle
              cx='260'
              cy='260'
              r='180'
              fill='none'
              stroke='var(--glow-highlight)'
              strokeWidth='2'
            />
          </svg>
          {/* On an HTML box of its own, so the GPU runs the ring (osu!path 027). */}
          <span className='absolute inset-0 animate-approach'>
            <svg width='520' height='520' viewBox='0 0 520 520' className='absolute inset-0'>
              <circle
                cx='260'
                cy='260'
                r='110'
                fill='none'
                stroke='var(--primary)'
                strokeWidth='3'
              />
            </svg>
          </span>
        </div>
        <div className='absolute right-0 bottom-0 w-[290px] animate-float [animation-delay:-2s]'>
          <div className='[transform:perspective(1200px)_rotateY(-18deg)_rotateX(8deg)_rotateZ(5deg)]'>
            <MapCard
              map={{
                ...map,
                href: localePath(locale, ROUTES.maps),
                stars: t.lists.withMods(f.stars(map.stars)),
                pp: f.pp(map.refPp),
              }}
              index={1}
              downloadable={false}
            />
          </div>
        </div>
        <div className='absolute top-2.5 left-2.5 w-[360px] animate-float'>
          <div className='gradient-border flex flex-col gap-[18px] rounded-[28px] p-6 shadow-[var(--tile-shadow),0_40px_100px_-36px_var(--glow-primary)] [transform:perspective(1200px)_rotateY(14deg)_rotateX(6deg)_rotateZ(-3deg)]'>
            <div className='flex items-center gap-3.5'>
              <div className='size-16 rounded-full bg-brand p-[3px]'>
                <div className='grid size-full place-items-center rounded-full bg-muted'>
                  <span className='text-gradient font-heading text-[28px] font-bold'>A</span>
                </div>
              </div>
              <div>
                <div className='font-heading text-[28px] leading-none font-bold'>AlmeisZ</div>
                <span className='mt-1.5 inline-block rounded-full bg-primary px-2.5 py-1 text-xs font-extrabold text-primary-foreground'>
                  {t.style.dt}
                </span>
              </div>
            </div>
            <div className='grid grid-cols-2 gap-2.5'>
              <div className='rounded-2xl bg-muted px-3.5 py-3'>
                <div className='text-xs font-bold text-muted-foreground'>
                  {t.player.performance}
                </div>
                <div className='font-heading text-2xl font-bold text-primary'>
                  {f.pp(player.pp)}
                </div>
              </div>
              <div className='rounded-2xl bg-muted px-3.5 py-3'>
                <div className='text-xs font-bold text-muted-foreground'>
                  {f.country(player.country)}
                </div>
                <div className='font-heading text-2xl font-bold'>{f.rank(player.rank)}</div>
              </div>
            </div>
            <SkillsRadar
              axes={PREVIEW.axes}
              accuracy={player.accuracy}
              messages={{ t, f }}
              compact
            />
          </div>
        </div>
      </div>
    </PauseOffscreen>
  );
}

export async function generateMetadata({ params }: PageProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return {
    title: { absolute: getDictionary(lang).t.site.homeTitle },
    alternates: alternatesFor(lang, ROUTES.search),
  };
}

/** The home page (docs/design/mockups/inicio.html): the search, examples and how it works. */
export default async function HomePage({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLocale(lang)) return null; // the layout already answered 404
  const messages = getDictionary(lang);
  const { t } = messages;
  return (
    <>
      <SiteHeader
        locale={lang}
        path='/'
        actions={
          <a
            href='#como'
            // On a phone the header keeps to one row: the section is right below.
            className='hidden min-h-11 items-center px-3.5 font-bold text-muted-foreground no-underline hover:text-primary sm:inline-flex'
          >
            {t.home.howItWorks}
          </a>
        }
      />
      <main className='relative z-[1]'>
        <section className='mx-auto grid max-w-[1344px] grid-cols-1 items-center gap-12 px-4 pt-16 pb-12 sm:px-8 min-[1080px]:grid-cols-2'>
          <div className='flex animate-rise flex-col gap-[22px]'>
            <span className='glass self-start rounded-full border border-border px-3.5 py-[7px] text-sm font-extrabold text-highlight'>
              {t.home.badge}
            </span>
            <h1 className='m-0 text-[clamp(40px,9vw,60px)] leading-[1.04] font-bold text-balance'>
              {t.home.title}
              <span className='text-gradient'>{t.home.titleHighlight}</span>
            </h1>
            <p className='m-0 max-w-[540px] text-[19px] leading-normal text-muted-foreground'>
              {t.home.intro}
            </p>
            <PlayerSearch variant='hero' locale={lang} />
            <p className='m-0 text-sm text-muted-foreground'>{t.home.linkHint}</p>
            <div className='flex flex-col gap-2.5'>
              <h2 className='m-0 font-sans text-[13px] font-extrabold tracking-[.08em] text-muted-foreground uppercase'>
                {t.home.tryWith}
              </h2>
              <ul className='m-0 flex list-none flex-wrap gap-2.5 p-0'>
                {EXAMPLES.map((name, index) => (
                  <li key={name}>
                    <Link
                      href={localePath(lang, playerPath(name))}
                      // No prefetch: each example is a cold profile of ~80 calls to osu!, which the
                      // home page would spend on every visit (docs/decisions.md, osu!path 016).
                      prefetch={false}
                      className='glass flex min-h-11 items-center gap-2.5 rounded-full border border-border py-1.5 pr-4 pl-1.5 font-extrabold text-foreground no-underline transition-[transform,border-color] duration-200 hover:-translate-y-[3px] hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
                    >
                      <span
                        className={`grid size-[34px] place-items-center rounded-full border-2 bg-muted font-heading text-[15px] font-bold ${index % 2 ? 'border-highlight text-highlight' : 'border-primary text-primary'}`}
                      >
                        {name.charAt(0)}
                      </span>
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <Preview {...messages} />
        </section>
        <section
          id='como'
          aria-labelledby='como-titulo'
          className='mx-auto flex max-w-[1344px] scroll-mt-24 flex-col gap-6 px-4 pt-6 pb-20 sm:px-8'
        >
          <h2 id='como-titulo' className='m-0 text-[30px] font-semibold'>
            {t.home.howItWorks}
          </h2>
          <ol className='m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-4 p-0'>
            {t.home.steps.map(({ title, text }, index) => (
              <li key={title} className='tile flex flex-col gap-3 p-7'>
                <span className='size-12 rounded-full bg-brand p-0.5'>
                  <span className='grid size-full place-items-center rounded-full bg-card font-heading text-xl font-bold'>
                    {index + 1}
                  </span>
                </span>
                <h3 className='m-0 text-[21px] font-semibold'>{title}</h3>
                <p className='m-0 leading-normal text-muted-foreground'>{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
