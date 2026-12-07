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
  it('lets a burst up to the limit through, then one more each time one refills', async () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({ limit: 3, windowMs: 60_000, ...clock });
    const times: number[] = [];
    await Promise.all(
      Array.from({ length: 5 }, () => limiter.acquire().then(() => times.push(clock.now()))),
    );
    expect(times).toEqual([0, 0, 0, 20_000, 40_000]); // 3 a minute: one every 20 s
  });

  it('keeps a long burst to the limit per window after the first', async () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({ limit: 60, windowMs: 60_000, ...clock });
    const times: number[] = [];
    for (let i = 0; i < 200; i += 1) {
      await limiter.acquire();
      times.push(clock.now());
    }
    expect(times.slice(0, 60).every((time) => time === 0)).toBe(true);
    expect(times[60]).toBe(1_000);
    expect(times.at(-1)).toBe(140_000); // 140 more at one a second
    const fromMinute = times.filter((time) => time >= 60_000 && time < 120_000);
    expect(fromMinute).toHaveLength(60);
  });

  it('lets a bigger burst through when told, and still refills at the limit', async () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({ limit: 60, windowMs: 60_000, burst: 80, ...clock });
    const times: number[] = [];
    for (let i = 0; i < 82; i += 1) {
      await limiter.acquire();
      times.push(clock.now());
    }
    expect(times.slice(0, 80).every((time) => time === 0)).toBe(true);
    expect(times.slice(80)).toEqual([1_000, 2_000]);
  });

  it('refills while idle, up to the limit', async () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({ limit: 2, windowMs: 1_000, ...clock });
    await limiter.acquire();
    await limiter.acquire();
    await clock.sleep(10_000); // idle: back to 2, not 20
    await limiter.acquire();
    await limiter.acquire();
    const before = clock.slept.length;
    await limiter.acquire();
    expect(clock.slept.slice(before)).toEqual([500]);
  });
});
