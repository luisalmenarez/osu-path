import { describe, expect, it, vi } from 'vitest';

import { createSharedRateLimiter, reservationWait } from './rate-limit';

describe('shared rate limiter', () => {
  it('goes at once while the bucket has tokens, and waits for its debt otherwise', () => {
    const perMs = 60 / 60_000; // one a second
    expect(reservationWait(79, perMs)).toBe(0);
    expect(reservationWait(0, perMs)).toBe(0);
    expect(reservationWait(-1, perMs)).toBe(1_000);
    expect(reservationWait(-2.5, perMs)).toBe(2_500);
  });

  it('sleeps as long as its reservation says', async () => {
    const sleep = vi.fn(async (_ms: number) => {});
    const fallback = { acquire: vi.fn(async () => {}) };
    const left = [3, -2];
    const limiter = createSharedRateLimiter({
      reserve: async () => left.shift()!,
      perMs: 1 / 1_000,
      fallback,
      onError: () => {},
      sleep,
    });
    await limiter.acquire();
    await limiter.acquire();
    expect(sleep.mock.calls).toEqual([[2_000]]);
    expect(fallback.acquire).not.toHaveBeenCalled();
  });

  it("falls back to the instance's own bucket when the store fails, and says so", async () => {
    const fallback = { acquire: vi.fn(async () => {}) };
    const onError = vi.fn();
    const limiter = createSharedRateLimiter({
      reserve: () => Promise.reject(new Error('connection refused')),
      perMs: 1 / 1_000,
      fallback,
      onError,
    });
    await limiter.acquire();
    expect(fallback.acquire).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenCalledOnce();
  });
});
