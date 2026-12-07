import { CloudOff, Users } from 'lucide-react';
import Image from 'next/image';
import type { ReactNode } from 'react';

import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CopyCommand } from '@/features/recommendations/components/CopyCommand';
import type { ListsInput } from '@/features/recommendations/load-lists';
import { getMapLists } from '@/features/recommendations/recommendations-data';
import {
  downloadCommand,
  type ListName,
  type Recommendation,
} from '@/features/recommendations/rules';
import { decimal, duration, integer } from '@/lib/format';

/*
 * "Para tu estilo", "Para pulir" and "Robar pp", each with its download command. Functional on
 * purpose: the final design comes in its own PR.
 */

type MapListProps = {
  title: string;
  description: string;
  maps: Recommendation[];
  command: string;
  intro?: ReactNode;
};

function MapList({ title, description, maps, command, intro }: MapListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className='text-base font-semibold'>{title}</h2>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-col gap-4'>
        {intro}
        {maps.length === 0 ? (
          <p className='text-sm text-muted-foreground'>Por ahora no hay mapas para esta lista.</p>
        ) : (
          <ol aria-label={title} className='flex flex-col gap-4'>
            {maps.map((map) => (
              <li key={map.key} className='flex gap-3 text-sm'>
                <Image
                  src={`https://assets.ppy.sh/beatmaps/${map.setId}/covers/list@2x.jpg`}
                  alt=''
                  width={64}
                  height={64}
                  className='size-16 shrink-0 rounded-md object-cover'
                />
                <div className='flex min-w-0 flex-col gap-0.5'>
                  <a
                    href={`https://osu.ppy.sh/beatmapsets/${map.setId}#osu/${map.beatmapId}`}
                    target='_blank'
                    rel='noreferrer'
                    className='font-medium underline-offset-4 hover:underline'
                  >
                    {map.artist} - {map.title} [{map.version}]
                  </a>
                  <span className='text-muted-foreground'>
                    +{map.mods.join('') || 'NM'} · {decimal.format(map.stars)}★ ·{' '}
                    {integer.format(map.bpm)} BPM · {duration(map.length)} · ~
                    {integer.format(map.refPp)} pp · en {map.holders}{' '}
                    {map.holders === 1 ? 'top' : 'tops'}
                  </span>
                  <span>{map.reason}</span>
                </div>
              </li>
            ))}
          </ol>
        )}
        <CopyCommand command={command} />
      </CardContent>
    </Card>
  );
}

type MapListsProps = {
  input: ListsInput;
  username: string;
  /** The skill to polish, shown above "Para pulir" (profile rules, nextStep). */
  nextStep: { title: string; reason: string };
};

/** The three lists; the page shows them inside Suspense, after the profile. */
export async function MapLists({ input, username, nextStep }: MapListsProps) {
  const lists = await getMapLists(input);
  if (lists.status === 'no-nearby') {
    return (
      <EmptyState
        icon={Users}
        title='No hay jugadores por encima en tu país'
        description='Las listas salen del top de los jugadores que están justo encima de ti en el ranking de tu país.'
      />
    );
  }
  if (lists.status === 'unavailable') {
    return (
      <EmptyState
        icon={CloudOff}
        title='No pudimos armar las listas'
        description='osu! no respondió a tiempo. Intenta de nuevo en unos minutos.'
      />
    );
  }
  const command = (list: ListName) => downloadCommand(username, list);
  return (
    <>
      <MapList
        title='Para tu estilo'
        description='Mapas de tu estilo que, con sus mods, caen en tus estrellas, BPM y duración.'
        maps={lists.style}
        command={command('estilo')}
      />
      <MapList
        title='Para pulir'
        description='Un poco por debajo de tu zona, con más de la habilidad que te falta.'
        maps={lists.polish}
        command={command('pulir')}
        intro={
          <section aria-label='Siguiente paso' className='rounded-lg bg-muted p-3'>
            <h3 className='font-semibold'>Siguiente paso: {nextStep.title}</h3>
            <p className='text-sm text-muted-foreground'>{nextStep.reason}</p>
          </section>
        }
      />
      <MapList
        title='Robar pp'
        description={`Del top de los ${lists.nearby} jugadores justo encima de ti en tu país, y que darían más que tu play #50 (${integer.format(lists.ppToBeat)} pp). Primero los de tus mods.`}
        maps={lists.steal}
        command={command('robar')}
      />
    </>
  );
}

/** While the lists are computed: the profile is already on screen. */
export function MapListsSkeleton() {
  return (
    <div aria-busy className='flex flex-col gap-4'>
      <span className='sr-only'>Buscando mapas para ti…</span>
      {['style', 'polish', 'steal'].map((list) => (
        <div key={list} className='h-64 rounded-xl bg-muted motion-safe:animate-pulse' />
      ))}
    </div>
  );
}
