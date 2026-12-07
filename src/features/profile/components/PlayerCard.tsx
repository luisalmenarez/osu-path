import { Download } from 'lucide-react';
import type { ReactNode } from 'react';

import { playerCardPath } from '@/config/routes';
import { cardFileName } from '@/features/profile/card-content';
import type { PlayerProfile } from '@/features/profile/profile-data';
import type { Format } from '@/lib/format';
import type { Messages } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/locales';

import { PlayerAvatar } from './PlayerAvatar';
import { ShareButton } from './ShareButton';
import { TiltCard } from './TiltCard';

type Ok = Extract<PlayerProfile, { status: 'ok' }>;

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'primary' | 'highlight';
}) {
  return (
    <div className='rounded-[18px] border border-border bg-muted px-4 py-3.5'>
      <div className='text-[13px] font-bold text-muted-foreground'>{label}</div>
      <div
        className={
          tone === 'primary'
            ? 'font-heading text-[30px] font-bold text-primary [text-shadow:0_0_24px_var(--glow-primary)]'
            : tone === 'highlight'
              ? 'font-heading text-[30px] font-bold text-highlight'
              : 'font-heading text-[30px] font-bold'
        }
      >
        {value}
      </div>
    </div>
  );
}

function StyleBar({
  label,
  share,
  fill,
  f,
}: {
  label: string;
  share: number;
  fill: string;
  f: Format;
}) {
  const percent = f.percent(share * 100);
  return (
    <div className='grid grid-cols-[minmax(0,170px)_minmax(0,1fr)_44px] items-center gap-3'>
      <span className='text-[15px] font-bold'>{label}</span>
      <div className='h-2 overflow-hidden rounded-full bg-muted'>
        <div
          className={`h-full animate-fill rounded-full ${fill}`}
          style={{ width: `${share * 100}%` }}
        />
      </div>
      <span className='text-right text-[15px] font-extrabold'>{percent}</span>
    </div>
  );
}

/** The player's card (docs/design/mockups/jugador.html): who they are, their numbers and style. */
export function PlayerCard({
  player,
  profile,
  messages: { t, f },
  locale,
  action,
}: Pick<Ok, 'player' | 'profile'> & {
  messages: Messages;
  locale: Locale;
  /** The page's own button next to download and share: "Este soy yo" (src/app composes it). */
  action?: ReactNode;
}) {
  const country = f.country(player.countryCode);
  const { style } = profile;
  // The card in the page's language; the file keeps its name in both.
  const cardPath = playerCardPath(player.username, locale);
  const fileName = cardFileName(player.username);
  return (
    // The glow stays on a still box: on the tilting card it would grow the moving layer by 100 px.
    <div className='h-full rounded-[28px] shadow-[var(--tile-shadow),0_40px_100px_-40px_var(--glow-primary)]'>
      <TiltCard className='gradient-border flex h-full flex-col gap-[22px] rounded-[28px] p-7'>
        <svg
          aria-hidden
          width='300'
          height='300'
          viewBox='0 0 300 300'
          className='pointer-events-none absolute -top-[90px] -right-[90px] opacity-[.28]'
        >
          <circle cx='150' cy='150' r='140' fill='none' stroke='var(--primary)' strokeWidth='3' />
          <circle cx='150' cy='150' r='96' fill='none' stroke='var(--highlight)' strokeWidth='3' />
          <circle cx='150' cy='150' r='52' fill='none' stroke='var(--primary)' strokeWidth='3' />
        </svg>
        <div className='flex items-center gap-[18px] [transform:translateZ(30px)]'>
          <PlayerAvatar src={player.avatarUrl} name={player.username} />
          <div className='flex min-w-0 flex-col gap-2'>
            <h1 className='m-0 text-[42px] leading-none font-bold break-words'>
              {player.username}
            </h1>
            <div className='flex flex-wrap gap-2'>
              <span className='rounded-full bg-primary px-3 py-[5px] text-[13px] font-extrabold text-primary-foreground'>
                {t.style[style.kind]}
              </span>
              <span className='rounded-full border border-border bg-muted px-3 py-[5px] text-[13px] font-bold text-muted-foreground'>
                {country}
              </span>
            </div>
          </div>
        </div>
        <div className='grid grid-cols-2 gap-3 [transform:translateZ(20px)]'>
          <Stat label={t.player.performance} value={f.pp(player.pp)} tone='primary' />
          <Stat label={t.player.countryRank(country)} value={f.rank(player.country_rank)} />
          <Stat label={t.player.globalRank} value={f.rank(player.global_rank)} />
          <Stat
            label={t.player.accuracy}
            value={f.percent(player.hit_accuracy, 2)}
            tone='highlight'
          />
        </div>
        <div className='flex flex-col gap-2.5'>
          <h2 className='m-0 font-sans text-[13px] font-extrabold tracking-[.08em] text-muted-foreground uppercase'>
            {t.player.playStyle}
          </h2>
          <StyleBar label={t.player.styleBars.dt} share={style.dt} fill='bg-brand-bar' f={f} />
          <StyleBar label={t.player.styleBars.hd} share={style.hd} fill='bg-highlight' f={f} />
          <StyleBar
            label={t.player.styleBars.noSpeed}
            share={style.noSpeed}
            fill='bg-muted-foreground'
            f={f}
          />
          <StyleBar
            label={t.player.styleBars.hr}
            share={style.hr}
            fill='bg-muted-foreground'
            f={f}
          />
        </div>
        <div className='mt-auto flex flex-wrap gap-2.5 [transform:translateZ(24px)]'>
          <a
            href={cardPath}
            download={fileName}
            className='inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-[15px] font-extrabold text-primary-foreground no-underline shadow-[0_10px_30px_-10px_var(--glow-primary)] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
          >
            <Download aria-hidden className='size-[18px]' />
            {t.player.download}
          </a>
          <ShareButton
            title={t.player.shareTitle(player.username)}
            cardUrl={cardPath}
            fileName={fileName}
            labels={{
              share: t.player.share,
              linkCopied: t.player.linkCopied,
              linkFailed: t.player.linkFailed,
              tapAgain: t.player.tapAgain,
            }}
          />
          {action}
        </div>
      </TiltCard>
    </div>
  );
}
