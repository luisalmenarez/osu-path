import { CloudOff, Users } from 'lucide-react';

import { StateTile } from '@/components/shared/StateTile';
import type { ListsInput } from '@/features/recommendations/load-lists';
import { getMapLists } from '@/features/recommendations/recommendations-data';
import {
  downloadCommand,
  type ListName,
  listSentence,
  polishChip,
  type Recommendation,
} from '@/features/recommendations/rules';

import type { MapCardData } from './MapCard';
import { MapListsTabs, type TabList } from './MapListsTabs';

const toCard = (map: Recommendation, chip?: string): MapCardData => ({
  key: map.key,
  setId: map.setId,
  beatmapId: map.beatmapId,
  title: map.title,
  version: map.version,
  mods: map.mods,
  stars: map.stars,
  refPp: map.refPp,
  chip,
});

/** The three lists; the page shows them inside Suspense, after the profile. */
export async function MapLists({ input, username }: { input: ListsInput; username: string }) {
  const lists = await getMapLists(input);
  if (lists.status === 'no-nearby') {
    return (
      <StateTile icon={Users} title='No hay jugadores por encima en tu país'>
        Las listas salen del top de los jugadores que están justo encima de ti en el ranking de tu
        país.
      </StateTile>
    );
  }
  if (lists.status === 'unavailable') {
    return (
      <StateTile icon={CloudOff} title='No pudimos armar tus listas'>
        osu! no respondió a tiempo. Intenta de nuevo en unos minutos.
      </StateTile>
    );
  }
  const player = { ...input, ppToBeat: lists.ppToBeat, nearby: lists.nearby };
  const tab = (
    name: ListName,
    label: string,
    maps: Recommendation[],
    chip: (m: Recommendation) => string | undefined,
  ): TabList => ({
    name,
    label,
    sentence: listSentence(name, maps, player),
    command: downloadCommand(username, name),
    maps: maps.map((map) => toCard(map, chip(map))),
  });
  return (
    <MapListsTabs
      lists={[
        tab('estilo', 'Para tu estilo', lists.style, () => undefined),
        tab('pulir', 'Para pulir', lists.polish, (map) => polishChip(map, player)),
        tab(
          'robar',
          'Robar pp',
          lists.steal,
          (map) => `En ${map.holders} ${map.holders === 1 ? 'top' : 'tops'}`,
        ),
      ]}
    />
  );
}

/** While the lists are computed: the profile is already on screen. */
export function MapListsSkeleton() {
  return (
    <section aria-busy aria-label='Mapas para ti' className='flex flex-col gap-5'>
      <h2 className='m-0 text-[30px] font-semibold'>Mapas para ti</h2>
      <p role='status' className='m-0 text-muted-foreground'>
        Estamos leyendo los tops de los jugadores cerca de ti. La primera vez tarda unos segundos.
      </p>
      <div className='grid grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-5'>
        {['first', 'second', 'third'].map((slot) => (
          <div key={slot} className='tile h-[262px] motion-safe:animate-pulse' />
        ))}
      </div>
    </section>
  );
}
