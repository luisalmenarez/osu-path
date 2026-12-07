import 'server-only';

import { logger } from '@/lib/logger';
import { keepInCatalog } from '@/lib/map-catalog';
import { isUnavailable } from '@/lib/osu-api/api';
import { osu } from '@/lib/osu-api/server';

import { type ListsInput, loadMapLists, loadRivalMaps } from './load-lists';
import type { RivalPlay } from './rules';

/** The three lists for the page, with the API cache. Public: no session. */
export async function getMapLists(input: ListsInput) {
  try {
    const result = await loadMapLists(osu, input);
    if (result.status !== 'ok') return result;
    const { measured, ...lists } = result;
    keepInCatalog(measured);
    return lists;
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable for the map lists');
    return { status: 'unavailable' as const };
  }
}

export type MapLists = Awaited<ReturnType<typeof getMapLists>>;

/** Another player's maps the player hasn't played, for the comparison. Public: no session. */
export async function getRivalMaps(
  player: Pick<ListsInput, 'userId' | 'comfort'>,
  plays: RivalPlay[],
) {
  try {
    return await loadRivalMaps(osu, player, plays);
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable for the rival maps');
    return { status: 'unavailable' as const };
  }
}
