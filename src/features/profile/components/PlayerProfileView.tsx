import { CloudOff, ListMusic, UserX } from 'lucide-react';
import Image from 'next/image';
import type { ReactNode } from 'react';

import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PlayerProfile } from '@/features/profile/profile-data';
import type { Range } from '@/features/profile/rules';

type Player = Extract<PlayerProfile, { player: unknown }>['player'];

const integer = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const percent = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 0 });
const countries = new Intl.DisplayNames(['es-CO'], { type: 'region' });

const rank = (value: number | null | undefined) =>
  value == null ? '—' : `#${integer.format(value)}`;
const duration = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;
const flag = (code: string) =>
  String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));
const span = (range: Range | null, format: (value: number) => string) =>
  range ? `${format(range.low)} – ${format(range.high)}` : '—';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className='text-base font-semibold'>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Stats({ items }: { items: [string, string][] }) {
  return (
    <dl className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className='text-xs text-muted-foreground'>{label}</dt>
          <dd className='text-lg font-semibold tabular-nums'>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function PlayerCard({ player }: { player: Player }) {
  return (
    <Card>
      <CardContent className='flex flex-col gap-4 sm:flex-row sm:items-center'>
        <Image src={player.avatarUrl} alt='' width={80} height={80} className='rounded-xl' />
        <div className='flex flex-col gap-3'>
          <h1 className='text-2xl font-semibold'>{player.username}</h1>
          <p className='text-sm text-muted-foreground'>
            <span aria-hidden>{flag(player.countryCode)}</span> {countries.of(player.countryCode)}
          </p>
          <Stats
            items={[
              ['pp', integer.format(player.pp)],
              ['Rank global', rank(player.global_rank)],
              ['Rank en el país', rank(player.country_rank)],
            ]}
          />
        </div>
      </CardContent>
    </Card>
  );
}

export function PlayerProfileView({ result }: { result: PlayerProfile }) {
  if (result.status === 'not-found') {
    return (
      <EmptyState
        icon={UserX}
        title='No encontramos a ese jugador'
        description='Revisa cómo se escribe el usuario de osu! o prueba con su ID.'
      />
    );
  }
  if (result.status === 'unavailable') {
    return (
      <EmptyState
        icon={CloudOff}
        title='osu! no responde'
        description='No pudimos consultar la API de osu!. Intenta de nuevo en unos minutos.'
      />
    );
  }
  if (result.status === 'few-scores') {
    return (
      <>
        <PlayerCard player={result.player} />
        <EmptyState
          icon={ListMusic}
          title='Aún no hay suficientes plays'
          description='Necesitamos al menos 10 scores en su top para calcular su estilo.'
        />
      </>
    );
  }

  const { style, comfort, aimShare, ceiling } = result.profile;
  const aim = aimShare ?? 0.5;
  return (
    <>
      <PlayerCard player={result.player} />
      <Section title={`Estilo: ${style.label}`}>
        <Stats
          items={[
            ['Con DT/NC', percent.format(style.dt)],
            ['Con HD', percent.format(style.hd)],
            ['Con HR', percent.format(style.hr)],
            ['Sin mods de velocidad', percent.format(style.noSpeed)],
          ]}
        />
      </Section>
      <Section title='Dónde rinde'>
        <Stats
          items={[
            ['Estrellas (con mods)', span(comfort.stars, decimal.format)],
            ['BPM efectivo', span(comfort.bpm, integer.format)],
            ['Duración efectiva', span(comfort.length, duration)],
            ['Techo: mejor play', `${integer.format(ceiling.bestPp)} pp`],
            [
              'Techo: estrellas del top 10',
              ceiling.top10Stars ? decimal.format(ceiling.top10Stars) : '—',
            ],
          ]}
        />
      </Section>
      <Section title='Aim y speed'>
        <div
          role='img'
          aria-label={`Aim ${percent.format(aim)}, speed ${percent.format(1 - aim)}`}
          className='flex h-3 overflow-hidden rounded-full bg-secondary'
        >
          <div className='bg-primary' style={{ width: `${aim * 100}%` }} />
        </div>
        <p className='mt-2 flex justify-between text-sm text-muted-foreground'>
          <span>Aim {percent.format(aim)}</span>
          <span>Speed {percent.format(1 - aim)}</span>
        </p>
      </Section>
      <Section title='Sus 5 mejores plays'>
        <ol className='flex flex-col gap-3'>
          {result.topPlays.map((play) => (
            <li key={play.id} className='flex justify-between gap-3 text-sm'>
              <span>
                <span className='font-medium'>{play.map}</span> [{play.version}]
                <span className='block text-muted-foreground'>
                  +{play.mods.join('') || 'NM'} · {decimal.format(play.stars)}★
                </span>
              </span>
              <span className='shrink-0 font-semibold whitespace-nowrap tabular-nums'>
                {play.pp == null ? '—' : `${integer.format(play.pp)} pp`}
              </span>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
