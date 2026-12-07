import { CloudOff, ListMusic, UserX } from 'lucide-react';
import type { CSSProperties } from 'react';

import { StateTile } from '@/components/shared/StateTile';
import type { PlayerProfile } from '@/features/profile/profile-data';
import { radarAxes, type Range, SCALES, spanOnScale } from '@/features/profile/rules';
import type { Messages } from '@/lib/i18n/dictionaries';

import { NextStepLink } from './NextStepLink';
import { PlayerCard } from './PlayerCard';
import { SkillsRadar } from './SkillsRadar';

type Ok = Extract<PlayerProfile, { status: 'ok' }>;

const eyebrow = 'text-xs font-extrabold tracking-[.08em] text-muted-foreground uppercase';
const rise = (delay: number): CSSProperties => ({ animationDelay: `${delay}s` });

function SkillsPanel({
  player,
  profile,
  messages,
}: Pick<Ok, 'player' | 'profile'> & { messages: Messages }) {
  const { t, f } = messages;
  const aim = profile.aimShare ?? 0.5;
  const [aimText, speedText] = [aim, 1 - aim].map((v) => f.percent(v * 100));
  return (
    <div
      className='tile flex animate-rise flex-col gap-3.5 p-6 shadow-[var(--tile-shadow),0_40px_100px_-50px_var(--glow-highlight)] min-[1001px]:col-span-4 min-[1001px]:row-span-4'
      style={rise(0.08)}
    >
      <h2 className={`m-0 font-sans text-[13px] ${eyebrow}`}>{t.player.skills}</h2>
      <SkillsRadar
        axes={radarAxes(profile, player.hit_accuracy)}
        accuracy={player.hit_accuracy}
        messages={messages}
      />
      <div className='flex flex-col gap-2'>
        <div className='flex justify-between text-sm font-extrabold'>
          <span className='text-primary'>Aim {aimText}</span>
          <span className='text-highlight'>Speed {speedText}</span>
        </div>
        <div className='flex h-2.5 gap-1'>
          <div
            className='animate-fill rounded-full bg-primary shadow-[0_0_14px_var(--glow-primary)]'
            style={{ width: `${aim * 100}%` }}
          />
          <div
            className='animate-fill rounded-full bg-highlight shadow-[0_0_14px_var(--glow-highlight)]'
            style={{ width: `${(1 - aim) * 100}%` }}
          />
        </div>
      </div>
      <section
        aria-label={t.player.nextStep}
        className='mt-auto flex flex-col gap-2 rounded-[18px] border border-border bg-muted p-[18px]'
      >
        <div className={`${eyebrow} text-highlight`}>{t.player.nextStep}</div>
        <h2 className='m-0 text-2xl font-semibold'>{t.nextStep.title[profile.nextStep.key]}</h2>
        <p className='m-0 text-[15px] leading-[1.45] text-muted-foreground'>
          {t.nextStep.reason(profile.nextStep, f)}
        </p>
        <NextStepLink label={t.player.nextStepLink} />
      </section>
    </div>
  );
}

type RangeCardProps = {
  title: string;
  range: Range | null;
  scale: { min: number; max: number };
  format: (value: number) => string;
  unit?: string;
  delay: number;
  /** The scale's ends: whole numbers, unless they are times. */
  scaleFormat: (value: number) => string;
};

function RangeCard(props: RangeCardProps) {
  const { title, range, scale, format, unit = '', delay, scaleFormat } = props;
  const span = range && spanOnScale(range, scale);
  return (
    <div
      className='tile flex animate-rise flex-col justify-center gap-2 px-[22px] py-[18px] min-[1001px]:col-span-3'
      style={rise(delay)}
    >
      <h2 className={`m-0 font-sans ${eyebrow}`}>{title}</h2>
      <div className='font-heading text-[26px] font-bold'>
        {range ? `${format(range.low)} – ${format(range.high)}${unit}` : '—'}
      </div>
      <div className='relative h-1.5 rounded-full bg-muted'>
        {span ? (
          <div
            className='absolute inset-y-0 min-w-2.5 rounded-full bg-brand-bar shadow-[0_0_12px_var(--glow-primary)]'
            style={{ left: `${span.left * 100}%`, width: `${span.width * 100}%` }}
          />
        ) : null}
      </div>
      <div className='flex justify-between text-xs font-bold text-muted-foreground'>
        <span>{`${scaleFormat(scale.min)}${unit}`}</span>
        <span>{`${scaleFormat(scale.max)}${unit}`}</span>
      </div>
    </div>
  );
}

function TopPlays({ plays, messages: { t, f } }: { plays: Ok['topPlays']; messages: Messages }) {
  return (
    <section className='flex flex-col gap-4'>
      <h2 className='m-0 text-[26px] font-semibold'>{t.player.topPlays}</h2>
      <ol
        aria-label={t.player.topPlays}
        className='m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(210px,100%),1fr))] gap-3.5 p-0'
      >
        {plays.map((play, index) => (
          <li key={play.id} className='tile flex min-w-0 flex-col gap-1.5 px-[18px] py-4'>
            <div className='flex items-center justify-between'>
              <span className='text-gradient font-heading text-2xl font-bold'>#{index + 1}</span>
              <span className='rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-extrabold text-highlight'>
                {play.mods.filter((mod) => mod !== 'CL').join(' ') || 'NM'}
              </span>
            </div>
            <div className='truncate text-[15px] font-extrabold'>{play.title}</div>
            <div className='truncate text-[13px] text-muted-foreground'>
              {play.version} · {f.percent(play.accuracy * 100, 2)}
            </div>
            <div className='flex items-baseline justify-between gap-2'>
              <span className='font-heading text-[22px] font-bold text-primary'>
                {play.pp == null ? '—' : f.pp(play.pp)}
              </span>
              <span className='text-[13px] font-extrabold text-highlight'>
                {f.stars(play.stars)}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The player's page above the lists (docs/design/mockups/jugador.html), or the state instead. */
export function PlayerProfileView({
  result,
  messages,
}: {
  result: PlayerProfile;
  messages: Messages;
}) {
  const { t, f, locale } = messages;
  if (result.status === 'not-found') {
    return (
      <StateTile icon={UserX} title={t.player.notFound.title}>
        {t.player.notFound.text}
      </StateTile>
    );
  }
  if (result.status === 'unavailable') {
    return (
      <StateTile icon={CloudOff} title={t.player.unavailable.title}>
        {t.player.unavailable.text}
      </StateTile>
    );
  }
  if (result.status === 'few-scores') {
    return (
      <StateTile icon={ListMusic} title={t.player.fewScores.title}>
        {t.player.fewScores.text(result.player.username)}
      </StateTile>
    );
  }

  const { player, profile } = result;
  const { comfort, ceiling } = profile;
  return (
    <>
      <section
        aria-label={t.player.profile}
        className='grid grid-cols-1 gap-4 min-[1001px]:grid-cols-12'
      >
        <div className='animate-rise min-[1001px]:col-span-5 min-[1001px]:row-span-4'>
          <PlayerCard player={player} profile={profile} messages={messages} locale={locale} />
        </div>
        <SkillsPanel player={player} profile={profile} messages={messages} />
        <RangeCard
          title={t.player.ranges.stars}
          range={comfort.stars}
          scale={SCALES.stars}
          format={(n) => f.decimal(n)}
          scaleFormat={f.integer}
          unit='★'
          delay={0.12}
        />
        <RangeCard
          title={t.player.ranges.bpm}
          range={comfort.bpm}
          scale={SCALES.bpm}
          format={f.integer}
          scaleFormat={f.integer}
          delay={0.18}
        />
        <RangeCard
          title={t.player.ranges.length}
          range={comfort.length}
          scale={SCALES.length}
          format={f.duration}
          scaleFormat={f.duration}
          delay={0.24}
        />
        <div
          className='tile flex animate-rise flex-col justify-center gap-1.5 px-[22px] py-[18px] min-[1001px]:col-span-3'
          style={rise(0.3)}
        >
          <h2 className={`m-0 font-sans ${eyebrow}`}>{t.player.ceiling}</h2>
          <div className='font-heading text-[30px] font-bold text-primary [text-shadow:0_0_24px_var(--glow-primary)]'>
            {f.pp(ceiling.bestPp)}
          </div>
          <div className='text-sm font-bold text-muted-foreground'>
            {t.player.top10(ceiling.top10Stars === null ? '—' : f.stars(ceiling.top10Stars))}
          </div>
        </div>
      </section>
      <TopPlays plays={result.topPlays} messages={messages} />
    </>
  );
}
