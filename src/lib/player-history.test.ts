import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OsuApiError } from '@/lib/osu-api/client';

const db = vi.hoisted(() => ({
  tracked: [] as { userId: number }[],
  done: [] as { userId: number }[],
  inserted: [] as { userId: number; day: Date }[],
}));
const osu = vi.hoisted(() => ({ getUser: vi.fn(), getBestScores: vi.fn() }));

vi.mock('@/lib/osu-api/server', () => ({ osu }));
vi.mock('@/lib/prisma', () => ({
  getPrisma: () => ({
    trackedPlayer: { findMany: async () => db.tracked },
    playerSnapshot: {
      findMany: async () => db.done,
      createMany: async ({ data }: { data: { userId: number; day: Date }[] }) => {
        db.inserted.push(...data);
        return { count: data.length };
      },
    },
  }),
}));

const { snapshotTracked } = await import('./player-history');

const STATS = { pp: 100, global_rank: 5, country_rank: 1, hit_accuracy: 99, play_count: 10 };

beforeEach(() => {
  db.tracked = [1, 2, 3].map((userId) => ({ userId }));
  db.done = [{ userId: 2 }];
  db.inserted = [];
  osu.getUser.mockReset().mockImplementation(async ({ id }: { id: number }) => ({
    id,
    statistics: STATS,
  }));
  osu.getBestScores.mockReset().mockResolvedValue([{ pp: 50, beatmap: { id: 9 } }]);
});

describe('snapshotTracked', () => {
  it("snapshots only the tracked players without today's, two calls each", async () => {
    expect(await snapshotTracked()).toEqual({ snapshots: 2, pending: 0 });
    expect(db.inserted.map((row) => row.userId)).toEqual([1, 3]);
    expect(osu.getUser).toHaveBeenCalledTimes(2);
    expect(osu.getBestScores).toHaveBeenCalledTimes(2);
    // Today as a calendar day: UTC midnight, the way the @db.Date column keeps it.
    expect(db.inserted[0]!.day.toISOString()).toMatch(/T00:00:00\.000Z$/);
  });

  it('leaves a player osu! fails for pending and still takes the others', async () => {
    osu.getUser.mockImplementation(async ({ id }: { id: number }) => {
      if (id === 1) throw new OsuApiError(503, '/users/1/osu');
      return { id, statistics: STATS };
    });
    expect(await snapshotTracked()).toEqual({ snapshots: 1, pending: 1 });
  });

  it('stops starting players once past its time budget', async () => {
    let time = 0;
    const now = () => (time += 30_000);
    db.tracked = Array.from({ length: 12 }, (_, index) => ({ userId: index + 10 }));
    // The clock moves 30 s a look: one batch of five fits, the other seven wait for the next run.
    expect(await snapshotTracked(now)).toEqual({ snapshots: 5, pending: 7 });
  });
});
