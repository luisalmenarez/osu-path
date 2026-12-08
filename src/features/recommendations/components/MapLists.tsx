import { CloudOff, Users } from 'lucide-react';

import { StateTile } from '@/components/shared/StateTile';
import { mapPath } from '@/config/routes';
import type { ListsInput } from '@/features/recommendations/load-lists';
import { getMapLists } from '@/features/recommendations/recommendations-data';
import {
  downloadCommand,
  type ListName,
  listSentence,
  polishChip,
  type Recommendation,
} from '@/features/recommendations/rules';
import type { Messages } from '@/lib/i18n/dictionaries';
import { localePath } from '@/lib/i18n/locales';
import type { MapSlot } from '@/lib/map-slot';

import type { MapCardData } from './MapCard';
import { MapListsTabs, type TabList } from './MapListsTabs';

/** A map as its card shows it, written in the page's language. */
const toCard = (
  map: Recommendation,
  { t, f, locale }: Messages,
  chip?: string,
  practice?: MapSlot,
): MapCardData => ({
  key: map.key,
  setId: map.setId,
  href: localePath(locale, mapPath(map.setId, { id: map.beatmapId, mods: map.mods.join('') })),
  title: map.title,
  version: map.version,
  mods: map.mods,
  stars: t.lists.withMods(f.stars(map.stars)),
  pp: f.pp(map.refPp),
  chip,
  practice: practice?.({ ...map, mods: map.mods.join('') }),
});

/** The three lists; the page shows them inside Suspense, after the profile. */
export async function MapLists({
  input,
  username,
  messages,
  practice,
}: {
  input: ListsInput;
  username: string;
  messages: Messages;
  /** The page's "Practicar" on each map. */
  practice?: MapSlot;
}) {
  const { t, f } = messages;
  const lists = await getMapLists(input);
  if (lists.status === 'no-nearby') {
    return (
      <StateTile icon={Users} title={t.lists.noNearby.title}>
        {t.lists.noNearby.text}
      </StateTile>
    );
  }
  if (lists.status === 'unavailable') {
    return (
      <StateTile icon={CloudOff} title={t.lists.unavailable.title}>
        {t.lists.unavailable.text}
      </StateTile>
    );
  }
  const player = { ...input, ppToBeat: lists.ppToBeat, nearby: lists.nearby };
  const tab = (
    name: ListName,
    maps: Recommendation[],
    chip: (m: Recommendation) => string | undefined,
  ): TabList => ({
    name,
    label: t.lists.names[name],
    sentence: t.lists.sentence(listSentence(name, maps, player), f),
    command: downloadCommand(username, name, messages.locale === 'en'),
    maps: maps.map((map) => toCard(map, messages, chip(map), practice)),
  });
  return (
    <MapListsTabs
      labels={{
        title: t.lists.title,
        tablist: t.lists.tablist,
        empty: t.lists.empty,
        copy: { copy: t.lists.copy, copied: t.lists.copied, failed: t.lists.copyFailed },
        download: {
          source: t.download.source,
          phone: t.download.phone,
          terminal: t.download.terminal,
          terminalText: t.download.terminalText,
        },
      }}
      lists={[
        tab('estilo', lists.style, () => undefined),
        tab('pulir', lists.polish, (map) => t.lists.polishChip(polishChip(map, player), f)),
        tab('robar', lists.steal, (map) => t.lists.holders(map.holders)),
      ]}
    />
  );
}

/** While the lists are computed: the profile is already on screen. The comparison's maps too. */
export function MapListsSkeleton({
  messages: { t },
  title = t.lists.title,
  text = t.lists.loading,
}: {
  messages: Messages;
  title?: string;
  text?: string;
}) {
  return (
    <section aria-busy aria-label={title} className='flex flex-col gap-5'>
      <h2 className='m-0 text-[30px] font-semibold'>{title}</h2>
      <p role='status' className='m-0 text-muted-foreground'>
        {text}
      </p>
      <div className='grid grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-5'>
        {['first', 'second', 'third'].map((slot) => (
          <div key={slot} className='tile h-[262px] motion-safe:animate-pulse' />
        ))}
      </div>
    </section>
  );
}
