import 'server-only';

import { after } from 'next/server';

import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import type { CatalogEntry } from '@/lib/map-catalog-entries';
import { getPrisma } from '@/lib/prisma';

/*
 * The map catalog grows with use (docs/decisions.md, osu!path 021): every map a profile or its
 * lists measured goes to Postgres after the response, with no extra call to osu!. Without a
 * database, or if it fails, the page is the same: nothing is kept and a warning is logged.
 */

const TIMEOUT_MS = 10_000;

/** Upserts the maps and their tops, then sums up each map's tops: one transaction. */
async function save(entries: CatalogEntry[]) {
  // The same order everywhere, so two requests that touch the same rows don't deadlock.
  const maps = [...entries].sort((a, b) => a.beatmapId - b.beatmapId || (a.mods < b.mods ? -1 : 1));
  const tops = maps.flatMap((m) =>
    m.tops.map((top) => ({ beatmapId: m.beatmapId, mods: m.mods, ...top })),
  );
  const col = <T>(rows: T[], pick: (row: T) => unknown) => rows.map(pick);
  const ids = col(maps, (m) => m.beatmapId);
  const mods = col(maps, (m) => m.mods);
  await getPrisma().$transaction(
    async (tx) => {
      await tx.$executeRaw`
        INSERT INTO catalog_maps
          (beatmap_id, mods, set_id, version, title, artist, creator, stars, aim, speed, bpm, length, updated_at)
        SELECT *, now() FROM unnest(
          ${ids}::int[], ${mods}::text[], ${col(maps, (m) => m.setId)}::int[],
          ${col(maps, (m) => m.version)}::text[], ${col(maps, (m) => m.title)}::text[],
          ${col(maps, (m) => m.artist)}::text[], ${col(maps, (m) => m.creator)}::text[],
          ${col(maps, (m) => m.stars)}::float8[], ${col(maps, (m) => m.aim)}::float8[],
          ${col(maps, (m) => m.speed)}::float8[], ${col(maps, (m) => m.bpm)}::float8[],
          ${col(maps, (m) => m.length)}::float8[])
        ON CONFLICT (beatmap_id, mods) DO UPDATE SET
          set_id = EXCLUDED.set_id, version = EXCLUDED.version, title = EXCLUDED.title,
          artist = EXCLUDED.artist, creator = COALESCE(EXCLUDED.creator, catalog_maps.creator),
          stars = EXCLUDED.stars, aim = EXCLUDED.aim, speed = EXCLUDED.speed,
          bpm = EXCLUDED.bpm, length = EXCLUDED.length, updated_at = now()`;
      if (tops.length === 0) return;
      await tx.$executeRaw`
        INSERT INTO catalog_tops (beatmap_id, mods, user_id, username, pp, updated_at)
        SELECT *, now() FROM unnest(
          ${col(tops, (t) => t.beatmapId)}::int[], ${col(tops, (t) => t.mods)}::text[],
          ${col(tops, (t) => t.userId)}::int[], ${col(tops, (t) => t.username)}::text[],
          ${col(tops, (t) => t.pp)}::float8[])
        ON CONFLICT (beatmap_id, mods, user_id) DO UPDATE SET
          username = EXCLUDED.username, pp = EXCLUDED.pp, updated_at = now()`;
      await tx.$executeRaw`
        UPDATE catalog_maps m SET tops = s.tops, pp = s.pp
        FROM (
          SELECT beatmap_id, mods, count(*)::int AS tops,
            percentile_cont(0.5) WITHIN GROUP (ORDER BY pp) AS pp
          FROM catalog_tops
          WHERE (beatmap_id, mods) IN (SELECT * FROM unnest(${ids}::int[], ${mods}::text[]))
          GROUP BY beatmap_id, mods
        ) s
        WHERE m.beatmap_id = s.beatmap_id AND m.mods = s.mods`;
    },
    { timeout: TIMEOUT_MS },
  );
}

/** Keeps what was measured, after the response: the page never waits for it nor fails by it. */
export function keepInCatalog(entries: CatalogEntry[]): void {
  if (!env.DATABASE_URL || entries.length === 0) return;
  after(() =>
    save(entries).catch((error: unknown) =>
      logger.warn(
        { errorName: error instanceof Error ? error.name : typeof error, maps: entries.length },
        'map catalog unavailable: the measured maps were not kept',
      ),
    ),
  );
}
