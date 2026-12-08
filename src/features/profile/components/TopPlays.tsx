import { CoverArt } from '@/components/shared/CoverArt';
import { NewTabLink } from '@/components/shared/NewTabLink';
import type { PlayerProfile } from '@/features/profile/profile-data';
import { TOP_PLAYS_FIRST } from '@/features/profile/rules';
import type { Messages } from '@/lib/i18n/dictionaries';

import { GradeBadge } from './GradeBadge';
import { TopPlaysList } from './TopPlaysList';

type Play = Extract<PlayerProfile, { status: 'ok' }>['topPlays'][number];

const muted = 'text-[13px] text-muted-foreground';
// Phone: two lines (rank, grade, title and pp; then difficulty, mods and accuracy). From lg, one
// row like osu!'s "Best Performance": rank, grade, cover, title, mods, accuracy and stars, pp.
const ROW_GRID =
  'grid items-center gap-x-3 gap-y-1.5 grid-cols-[auto_auto_minmax(0,1fr)_auto] [grid-template-areas:"rank_grade_title_pp"_"meta_meta_meta_meta"] lg:gap-x-4 lg:grid-cols-[2.75rem_2.75rem_7.5rem_minmax(0,1fr)_auto_6.5rem_7.5rem] lg:[grid-template-areas:"rank_grade_thumb_title_mods_acc_pp"]';

export function Mods({ mods }: { mods: string[] }) {
  return (
    <span className='flex flex-wrap gap-1'>
      {(mods.length > 0 ? mods : ['NM']).map((mod) => (
        <span
          key={mod}
          className='rounded-full border border-border bg-muted px-2 py-0.5 text-xs font-extrabold text-highlight'
        >
          {mod}
        </span>
      ))}
    </span>
  );
}

function Stars({ play, messages: { t, f } }: { play: Play; messages: Messages }) {
  if (!play.starsEstimated) return <span>{f.stars(play.stars)}</span>;
  return (
    <span title={t.player.estimatedStars}>
      ~{f.stars(play.stars, 1)}
      <span className='sr-only'> ({t.player.estimated})</span>
    </span>
  );
}

function Row({
  play,
  index,
  now,
  messages,
}: {
  play: Play;
  index: number;
  now: number;
  messages: Messages;
}) {
  const { t, f } = messages;
  const accuracy = f.percent(play.accuracy * 100, 2);
  return (
    <li>
      <NewTabLink
        href={`https://osu.ppy.sh/beatmapsets/${play.setId}#osu/${play.beatmapId}`}
        newTab={t.site.newTab}
        className={`group ${ROW_GRID} rounded-stat border border-border bg-card px-3 py-2.5 text-foreground no-underline relative shadow-[var(--tile-shadow)] after:pointer-events-none after:absolute after:-inset-px after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_var(--primary),0_12px_36px_-18px_var(--glow-primary)] after:transition-opacity after:duration-200 hover:after:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none lg:px-4`}
      >
        <span className='text-gradient font-heading text-xl font-bold [grid-area:rank] lg:text-2xl'>
          #{index + 1}
        </span>
        <span className='[grid-area:grade]'>
          <GradeBadge grade={play.grade} t={t} />
        </span>
        {/* The cover, cut to the row and fading into it; the generated art if it doesn't load. */}
        <span
          aria-hidden
          className='relative hidden h-14 overflow-hidden rounded-[12px] bg-art [mask-image:linear-gradient(to_right,black_55%,transparent)] [grid-area:thumb] lg:block'
        >
          <span className='absolute inset-0 transition-transform duration-500 ease-(--ease-out-soft) motion-safe:group-hover:scale-110'>
            <CoverArt setId={play.setId} index={index} />
          </span>
        </span>
        <span className='flex min-w-0 flex-col [grid-area:title]'>
          <span className='truncate text-[15px]'>
            <span className='font-extrabold'>{play.title}</span>{' '}
            <span className='text-muted-foreground'>{t.player.by(play.artist)}</span>
          </span>
          <span className={`hidden truncate lg:block ${muted}`}>
            {play.version} · {f.ago(play.endedAt, now)}
          </span>
        </span>
        <span className='hidden [grid-area:mods] lg:block'>
          <Mods mods={play.mods} />
        </span>
        <span className='hidden flex-col items-end text-sm font-extrabold [grid-area:acc] lg:flex'>
          <span className='text-highlight'>{accuracy}</span>
          <span className='text-muted-foreground'>
            <Stars play={play} messages={messages} />
          </span>
        </span>
        <span className='flex flex-col items-end [grid-area:pp]'>
          <span className='font-heading text-xl leading-tight font-bold text-primary lg:text-[26px]'>
            {play.pp == null ? '—' : f.pp(play.pp)}
          </span>
          <span title={t.player.weighted} className={`hidden lg:block ${muted}`}>
            {f.pp(play.weight.pp)} · {f.percent(play.weight.percentage)}
          </span>
        </span>
        {/* Phone: the second line. */}
        <span
          className={`flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 [grid-area:meta] lg:hidden ${muted}`}
        >
          <span className='max-w-full truncate'>{play.version}</span>
          <Mods mods={play.mods} />
          <span className='font-extrabold text-highlight'>{accuracy}</span>
        </span>
      </NewTabLink>
    </li>
  );
}

/**
 * "Tus mejores plays" as rows, like osu!'s "Best Performance", in osu!path's design: the first 10,
 * and the rest of the top 50 behind "Ver más". `now` is when the profile was read, for "hace 3
 * meses".
 */
export function TopPlays({
  plays,
  now,
  messages,
}: {
  plays: Play[];
  now: number;
  messages: Messages;
}) {
  const { t } = messages;
  return (
    <section aria-labelledby='mejores-plays' className='flex flex-col gap-4'>
      <h2 id='mejores-plays' className='m-0 text-[26px] font-semibold'>
        {t.player.topPlays}
      </h2>
      <TopPlaysList
        total={plays.length}
        first={TOP_PLAYS_FIRST}
        label={t.player.topPlays}
        labels={{
          more: t.player.showMore(plays.length - TOP_PLAYS_FIRST),
          less: t.player.showLess,
        }}
      >
        {plays.map((play, index) => (
          <Row key={play.id} play={play} index={index} now={now} messages={messages} />
        ))}
      </TopPlaysList>
    </section>
  );
}
