import { Download } from 'lucide-react';

import { playerCardPath } from '@/config/routes';
import { cardFileName } from '@/features/profile/card-content';
import type { PlayerProfile } from '@/features/profile/profile-data';
import { countryName, decimal, formatPercent, formatPp, formatRank } from '@/lib/format';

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

function StyleBar({ label, share, fill }: { label: string; share: number; fill: string }) {
  const percent = formatPercent(share * 100);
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
export function PlayerCard({ player, profile }: Pick<Ok, 'player' | 'profile'>) {
  const country = countryName(player.countryCode);
  const { style } = profile;
  const cardPath = playerCardPath(player.username);
  const fileName = cardFileName(player.username);
  return (
    <TiltCard className='gradient-border flex h-full flex-col gap-[22px] rounded-[28px] p-7 shadow-[var(--tile-shadow),0_40px_100px_-40px_var(--glow-primary)]'>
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
          <h1 className='m-0 text-[42px] leading-none font-bold break-words'>{player.username}</h1>
          <div className='flex flex-wrap gap-2'>
            <span className='rounded-full bg-primary px-3 py-[5px] text-[13px] font-extrabold text-primary-foreground'>
              {style.label}
            </span>
            <span className='rounded-full border border-border bg-muted px-3 py-[5px] text-[13px] font-bold text-muted-foreground'>
              {country}
            </span>
          </div>
        </div>
      </div>
      <div className='grid grid-cols-2 gap-3 [transform:translateZ(20px)]'>
        <Stat label='Performance' value={formatPp(player.pp)} tone='primary' />
        <Stat label={`Puesto en ${country}`} value={formatRank(player.country_rank)} />
        <Stat label='Puesto global' value={formatRank(player.global_rank)} />
        <Stat
          label='Precisión'
          value={formatPercent(player.hit_accuracy, decimal)}
          tone='highlight'
        />
      </div>
      <div className='flex flex-col gap-2.5'>
        <h2 className='m-0 font-sans text-[13px] font-extrabold tracking-[.08em] text-muted-foreground uppercase'>
          Estilo de juego
        </h2>
        <StyleBar label='DT / NC' share={style.dt} fill='bg-brand-bar' />
        <StyleBar label='HD' share={style.hd} fill='bg-highlight' />
        <StyleBar label='Sin mods de velocidad' share={style.noSpeed} fill='bg-muted-foreground' />
        <StyleBar label='HR' share={style.hr} fill='bg-muted-foreground' />
      </div>
      <div className='mt-auto flex flex-wrap gap-2.5 [transform:translateZ(24px)]'>
        <a
          href={cardPath}
          download={fileName}
          className='inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-[15px] font-extrabold text-primary-foreground no-underline shadow-[0_10px_30px_-10px_var(--glow-primary)] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
        >
          <Download aria-hidden className='size-[18px]' />
          Descargar mi carta
        </a>
        <ShareButton
          title={`${player.username} en osu!path`}
          cardUrl={cardPath}
          fileName={fileName}
        />
      </div>
    </TiltCard>
  );
}
