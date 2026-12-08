import 'server-only';

import { cache } from 'react';

import { logger } from '@/lib/logger';
import { keepInCatalog } from '@/lib/map-catalog';
import { isUnavailable } from '@/lib/osu-api/api';
import { osu } from '@/lib/osu-api/server';
import { keepTodaySnapshot } from '@/lib/player-history';
import { snapshotOf } from '@/lib/player-snapshot';

import { loadProfile } from './load-profile';

/**
 * The player's profile for the page, with the API cache. Public: no session. Once per request:
 * the page and its metadata ask for it.
 */
export const getPlayerProfile = cache(async (query: string) => {
  try {
    const result = await loadProfile(osu, query);
    if (result.status !== 'ok') return result;
    const { measured, ...profile } = result;
    keepInCatalog(measured);
    // Today's snapshot for the player's progress (osu!path 031), from what was just read.
    const [best] = profile.topPlays;
    keepTodaySnapshot(snapshotOf(profile.player.id, profile.player, best));
    return profile;
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable');
    return { status: 'unavailable' as const };
  }
});

export type PlayerProfile = Awaited<ReturnType<typeof getPlayerProfile>>;
