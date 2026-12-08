import { CloudOff } from 'lucide-react';

import { mapPath } from '@/config/routes';
import { getRivalMaps } from '@/features/recommendations/recommendations-data';
import type { PlayerContext, RivalPlay } from '@/features/recommendations/rules';
import type { Messages } from '@/lib/i18n/dictionaries';
import { localePath } from '@/lib/i18n/locales';
import type { MapSlot } from '@/lib/map-slot';

import { MapCard } from './MapCard';

/**
 * "Mapas de [b] que [a] no ha jugado": the comparison's "Robar pp" from a chosen player, with the
 * same card as the lists. The page shows it inside Suspense: the player's most played maps take a
 * while the first time.
 */
export async function RivalMaps({
  player,
  rival,
  plays,
  messages,
  practice,
}: {
  player: { userId: number; name: string; comfort: PlayerContext['comfort'] };
  rival: string;
  plays: RivalPlay[];
  messages: Messages;
  /** The page's "Practicar" on each map. */
  practice?: MapSlot;
}) {
  const { t, f } = messages;
  const result = await getRivalMaps(player, plays);
  return (
    <section aria-labelledby='mapas-rival' className='flex flex-col gap-5'>
      <div className='flex flex-col gap-2'>
        <h2 id='mapas-rival' className='m-0 text-[30px] font-semibold'>
          {t.compare.maps.title(player.name, rival)}
        </h2>
        <p className='m-0 max-w-[780px] text-muted-foreground'>
          {t.compare.maps.sentence(player.name, rival)}
        </p>
      </div>
      {result.status === 'unavailable' ? (
        <div className='tile flex items-center gap-3 px-6 py-5'>
          <CloudOff aria-hidden className='size-6 shrink-0 text-primary' />
          <p className='m-0'>
            <strong>{t.compare.maps.unavailable.title}.</strong> {t.compare.maps.unavailable.text}
          </p>
        </div>
      ) : result.maps.length === 0 ? (
        <p className='tile m-0 px-6 py-5 text-muted-foreground'>
          {t.compare.maps.empty(player.name, rival)}
        </p>
      ) : (
        <div className='grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-5'>
          {result.maps.map((map, index) => (
            <MapCard
              key={map.key}
              index={index}
              map={{
                key: map.key,
                setId: map.setId,
                href: localePath(
                  messages.locale,
                  mapPath(map.setId, { id: map.beatmapId, mods: map.mods.join('') }),
                ),
                title: map.title,
                version: map.version,
                mods: map.mods,
                stars: t.lists.withMods(f.stars(map.stars)),
                pp: f.pp(map.pp ?? 0),
                chip: t.compare.maps.position(map.position),
                practice: practice?.({ ...map, mods: map.mods.join('') }),
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
