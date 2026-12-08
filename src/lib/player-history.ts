import 'server-only';

import { after } from 'next/server';

import { localDateOf } from '@/lib/dates';
import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { inBatches } from '@/lib/osu-api/api';
import { osu } from '@/lib/osu-api/server';
import { loadSnapshot, type Snapshot } from '@/lib/player-snapshot';
import { getPrisma } from '@/lib/prisma';

/*
 * The players' daily history (docs/decisions.md, osu!path 030): one snapshot per player and day,
 * the first of the day wins. A profile visit keeps its own after the response, with no extra
 * call; the daily cron takes the tracked players' ("Este soy yo"). Without a database, or if it
 * fails, the page is the same: nothing is kept and a warning is logged.
 */

/** Past this, the cron leaves the rest for its next run: a Vercel function has a time limit. */
const CRON_BUDGET_MS = 45_000;

/** Today in APP_TIMEZONE, as the @db.Date column takes it (UTC midnight). */
export const today = (now = new Date()) =>
  new Date(`${localDateOf(now, env.APP_TIMEZONE)}T00:00:00Z`);

const warn = (what: string) => (error: unknown) =>
  logger.warn({ errorName: error instanceof Error ? error.name : typeof error }, what);

function insert(snapshots: Snapshot[], day: Date) {
  return getPrisma().playerSnapshot.createMany({
    data: snapshots.map((snapshot) => ({ ...snapshot, day })),
    skipDuplicates: true,
  });
}

/** A profile visit: today's snapshot if the player has none yet, after the response. */
export function keepTodaySnapshot(snapshot: Snapshot): void {
  if (!env.DATABASE_URL) return;
  after(() => insert([snapshot], today()).catch(warn('player history unavailable: no snapshot')));
}

/** "Este soy yo": the cron follows the player from now on. Only their ID and public name. */
export function trackPlayer(player: { id: number; name: string }): void {
  if (!env.DATABASE_URL) return;
  after(() =>
    getPrisma()
      .trackedPlayer.upsert({
        where: { userId: player.id },
        create: { userId: player.id, username: player.name },
        update: { username: player.name },
      })
      .catch(warn('player history unavailable: the player was not tracked')),
  );
}

/** "Dejar de ser este jugador": the cron stops following them; their history stays. */
export function untrackPlayer(id: number): void {
  if (!env.DATABASE_URL) return;
  after(() =>
    getPrisma()
      .trackedPlayer.deleteMany({ where: { userId: id } })
      .catch(warn('player history unavailable: the player was not untracked')),
  );
}

/**
 * The cron: today's snapshot of every tracked player who has none yet, two calls each through the
 * shared limiter, five at a time. A player osu! fails for is retried on the next run; past the
 * budget the rest wait too. Returns how many were taken and how many are still missing.
 */
export async function snapshotTracked(now = Date.now) {
  const prisma = getPrisma();
  const day = today();
  const start = now();
  const [tracked, done] = await Promise.all([
    prisma.trackedPlayer.findMany({ select: { userId: true }, orderBy: { userId: 'asc' } }),
    prisma.playerSnapshot.findMany({ where: { day }, select: { userId: true } }),
  ]);
  const taken = new Set(done.map((row) => row.userId));
  const pending = tracked.map((row) => row.userId).filter((id) => !taken.has(id));
  let count = 0;
  for (let index = 0; index < pending.length && now() - start < CRON_BUDGET_MS; index += 5) {
    const read = await inBatches(pending.slice(index, index + 5), (id) =>
      loadSnapshot(osu, id).catch((error: unknown) => {
        warn('osu! unavailable: a tracked player was not snapshot')(error);
        return null;
      }),
    );
    const snapshots = read.filter((snapshot) => snapshot !== null);
    count += (await insert(snapshots, day)).count;
  }
  return { snapshots: count, pending: pending.length - count };
}
