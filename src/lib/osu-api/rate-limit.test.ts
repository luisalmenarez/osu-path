import { describe, expect, it } from 'vitest';

import { createRateLimiter } from './rate-limit';

/** A clock that only moves when the limiter sleeps. */
function fakeClock() {
  let time = 0;
  const slept: number[] = [];
  return {
    now: () => time,
    sleep: (ms: number) => {
      slept.push(ms);
      time += ms;
      return Promise.resolve();
    },
    slept,
  };
}

describe('createRateLimiter', () => {
  it('lets a burst up to the limit through, then waits for the window to free a slot', async () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({ limit: 3, windowMs: 60_000, ...clock });
    const times: number[] = [];
    await Promise.all(
      Array.from({ length: 5 }, () => limiter.acquire().then(() => times.push(clock.now()))),
    );
    expect(times).toEqual([0, 0, 0, 60_000, 60_000]);
    expect(clock.slept).toEqual([60_000]);
  });

  it('never lets more than the limit into any window over a long burst', async () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({ limit: 60, windowMs: 60_000, ...clock });
    const times: number[] = [];
    for (let i = 0; i < 200; i += 1) {
      await limiter.acquire();
      times.push(clock.now());
    }
    for (const start of times) {
      expect(times.filter((t) => t >= start && t < start + 60_000).length).toBeLessThanOrEqual(60);
    }
  });
});
