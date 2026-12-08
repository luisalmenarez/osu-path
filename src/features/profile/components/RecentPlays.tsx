import { Clock } from 'lucide-react';

import { CoverArt } from '@/components/shared/CoverArt';
import { NewTabLink } from '@/components/shared/NewTabLink';
import { StateTile } from '@/components/shared/StateTile';
import type { RecentPlay, ReplayMap } from '@/features/profile/recent';
import type { RecentPlays as Result } from '@/features/profile/recent-data';
import type { Messages } from '@/lib/i18n/dictionaries';
import type { MapSlot } from '@/lib/map-slot';
import { canonicalMods } from '@/lib/osu-api/mods';

import { GradeBadge } from './GradeBadge';
import { Mods } from './TopPlays';

type Ok = Extract<Result, { status: 'ok' }>;

const eyebrow = 'text-xs font-extrabold tracking-[.08em] text-muted-foreground uppercase';
const muted = 'text-[13px] text-muted-foreground';
const osuUrl = (play: RecentPlay) =>
  `https://osu.ppy.sh/beatmapsets/${play.setId}#osu/${play.beatmapId}`;
// Like "Tus mejores plays": two lines on the phone, one row from lg (grade, cover, title, mods,
// accuracy with misses and combo, pp with the time).
const ROW_GRID =
  'grid items-center gap-x-3 gap-y-1.5 grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:"grade_title_pp"_"meta_meta_meta"] lg:gap-x-4 lg:grid-cols-[2.75rem_7.5rem_minmax(0,1fr)_auto_8rem_7rem] lg:[grid-template-areas:"grade_thumb_title_mods_acc_pp"]';

function Summary({ summary, messages: { t, f } }: { summary: Ok['summary']; messages: Messages }) {
  const stats = [
    { label: t.recent.plays, value: f.integer(summary.plays) },
    { label: t.recent.passes, value: f.integer(summary.passes) },
    { label: t.recent.bestPp, value: summary.bestPp == null ? '—' : f.pp(summary.bestPp) },
    { label: t.recent.intoTop, value: f.integer(summary.intoTop) },
  ];
  return (
    <section aria-labelledby='sesion' className='tile flex animate-rise flex-col gap-4 p-6'>
      <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
        <h2 id='sesion' className='m-0 text-[26px] font-semibold'>
          {t.recent.session}
        </h2>
        <p className={`m-0 ${muted}`}>{t.recent.window}</p>
      </div>
      <dl className='m-0 grid grid-cols-2 gap-3 sm:grid-cols-4'>
        {stats.map((stat) => (
          <div
            key={stat.label}
            className='flex flex-col gap-1 rounded-stat border border-border bg-muted px-4 py-3'
          >
            <dt className={eyebrow}>{stat.label}</dt>
            <dd className='m-0 font-heading text-[28px] leading-tight font-bold text-primary'>
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The cover, cut to the row and fading into it; the generated art if it doesn't load. */
function Thumb({ play, index }: { play: RecentPlay; index: number }) {
  return (
    <span
      aria-hidden
      className='relative hidden h-14 overflow-hidden rounded-[12px] bg-art [mask-image:linear-gradient(to_right,black_55%,transparent)] [grid-area:thumb] lg:block'
    >
      <span className='absolute inset-0 transition-transform duration-500 ease-(--ease-out-soft) motion-safe:group-hover:scale-110'>
        <CoverArt setId={play.setId} index={index} />
      </span>
    </span>
  );
}

function Title({ play, messages: { t } }: { play: RecentPlay; messages: Messages }) {
  return (
    <span className='truncate text-[15px]'>
      <span className='font-extrabold'>{play.title}</span>{' '}
      <span className='text-muted-foreground'>{t.player.by(play.artist)}</span>
    </span>
  );
}

function Row({
  play,
  index,
  now,
  messages,
}: {
  play: RecentPlay;
  index: number;
  now: number;
  messages: Messages;
}) {
  const { t, f } = messages;
  const accuracy = f.percent(play.accuracy * 100, 2);
  const misses = t.recent.misses(play.misses);
  const combo = t.recent.combo(f.integer(play.combo));
  const when = play.passed
    ? f.ago(play.endedAt, now)
    : `${t.recent.failedAt(f.percent(play.progress * 100))} · ${f.ago(play.endedAt, now)}`;
  return (
    <li>
      <NewTabLink
        href={osuUrl(play)}
        newTab={t.site.newTab}
        className={`group ${ROW_GRID} relative rounded-stat border border-border bg-card px-3 py-2.5 text-foreground no-underline shadow-[var(--tile-shadow)] after:pointer-events-none after:absolute after:-inset-px after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_var(--primary),0_12px_36px_-18px_var(--glow-primary)] after:transition-opacity after:duration-200 hover:after:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none lg:px-4`}
      >
        <span className='[grid-area:grade]'>
          <GradeBadge grade={play.grade} t={t} />
        </span>
        <Thumb play={play} index={index} />
        <span className='flex min-w-0 flex-col [grid-area:title]'>
          <Title play={play} messages={messages} />
          <span className={`hidden truncate lg:block ${muted}`}>
            {play.version} · {when}
          </span>
        </span>
        <span className='hidden [grid-area:mods] lg:block'>
          <Mods mods={play.mods} />
        </span>
        <span className='hidden flex-col items-end text-sm font-extrabold [grid-area:acc] lg:flex'>
          <span className='text-highlight'>{accuracy}</span>
          <span className='text-muted-foreground'>
            {misses} · {combo}
          </span>
        </span>
        <span className='flex flex-col items-end [grid-area:pp]'>
          <span className='font-heading text-xl leading-tight font-bold text-primary lg:text-[26px]'>
            {play.pp == null ? '—' : f.pp(play.pp)}
          </span>
          {play.inTop ? (
            <span className='text-xs font-extrabold text-highlight'>{t.recent.inTop}</span>
          ) : null}
        </span>
        {/* Phone: the second line. */}
        <span
          className={`flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 [grid-area:meta] lg:hidden ${muted}`}
        >
          <span className='max-w-full truncate'>{play.version}</span>
          <Mods mods={play.mods} />
          <span className='font-extrabold text-highlight'>{accuracy}</span>
          <span>
            {misses} · {combo}
          </span>
          <span>{when}</span>
        </span>
      </NewTabLink>
    </li>
  );
}

function ReplayCard({
  map,
  index,
  messages,
  practice,
}: {
  map: ReplayMap;
  index: number;
  messages: Messages;
  practice?: MapSlot;
}) {
  const { t, f } = messages;
  const { play } = map;
  return (
    <li className='tile relative flex flex-col gap-3 p-0'>
      <span aria-hidden className='relative block h-24 overflow-hidden rounded-t-[23px] bg-art'>
        <CoverArt setId={play.setId} index={index} />
        <span className='absolute top-3 left-3'>
          <GradeBadge grade={play.grade} t={t} />
        </span>
      </span>
      {practice ? (
        <div className='absolute top-[38px] right-3'>
          {practice({ ...play, mods: canonicalMods(play.mods).join('') })}
        </div>
      ) : null}
      <div className='flex flex-col gap-2 px-4 pb-4'>
        <NewTabLink
          href={osuUrl(play)}
          newTab={t.site.newTab}
          className='flex min-w-0 flex-col text-foreground no-underline hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
        >
          <Title play={play} messages={messages} />
          <span className={`truncate ${muted}`}>{play.version}</span>
        </NewTabLink>
        <Mods mods={play.mods} />
        <p className='m-0 text-[15px] leading-[1.45] font-bold text-highlight'>
          {t.recent.reason(map.reason, f)}
        </p>
      </div>
    </li>
  );
}

/**
 * A player's last 24 hours (osu!path 030): the session in numbers, "Para repetir" and every play,
 * failed ones too. `now` is when they were read, for "hace 3 horas".
 */
export function RecentPlays({
  result,
  messages,
  practice,
}: {
  result: Ok;
  messages: Messages;
  /** The page's "Practicar" on each map worth replaying (osu!path 033). */
  practice?: MapSlot;
}) {
  const { t } = messages;
  if (result.plays.length === 0) {
    return (
      <StateTile icon={Clock} title={t.recent.empty.title}>
        {t.recent.empty.text(result.player.username)}
      </StateTile>
    );
  }
  return (
    <div className='flex flex-col gap-12'>
      <Summary summary={result.summary} messages={messages} />
      <section aria-labelledby='para-repetir' className='flex flex-col gap-4'>
        <div className='flex flex-col gap-1'>
          <h2 id='para-repetir' className='m-0 text-[26px] font-semibold'>
            {t.recent.replay}
          </h2>
          <p className='m-0 max-w-[68ch] text-muted-foreground'>{t.recent.replayIntro}</p>
        </div>
        {result.replay.length > 0 ? (
          <ul className='m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3'>
            {result.replay.map((map, index) => (
              <ReplayCard
                key={map.play.id}
                map={map}
                index={index}
                messages={messages}
                practice={practice}
              />
            ))}
          </ul>
        ) : (
          <p className='m-0 rounded-stat border border-dashed border-border px-4 py-6 text-center text-muted-foreground'>
            {t.recent.replayEmpty}
          </p>
        )}
      </section>
      <section aria-labelledby='plays-recientes' className='flex flex-col gap-4'>
        <h2 id='plays-recientes' className='m-0 text-[26px] font-semibold'>
          {t.recent.list}
        </h2>
        <ol aria-label={t.recent.list} className='m-0 flex list-none flex-col gap-2 p-0'>
          {result.plays.map((play, index) => (
            <Row key={play.id} play={play} index={index} now={result.readAt} messages={messages} />
          ))}
        </ol>
      </section>
    </div>
  );
}
