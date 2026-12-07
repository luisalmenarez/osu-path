/**
 * A bucket of `burst` calls (`limit` unless told otherwise) that refills at `limit` per
 * `windowMs`, one at a time: a burst of up to `burst` goes at once, and a long one keeps to
 * `limit` per window. Past it, a caller waits for the next call to refill. Callers take turns in
 * order, so none is starved. One per client: in the app, one per server instance
 * (docs/decisions.md, osu!path 011, 013 and 014).
 */
export function createRateLimiter(options: {
  limit: number;
  windowMs: number;
  burst?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}) {
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? ((ms: number) => new Promise((done) => setTimeout(done, ms)));
  const perMs = options.limit / options.windowMs;
  const capacity = options.burst ?? options.limit;
  let tokens = capacity;
  let updated = now();
  let queue: Promise<void> = Promise.resolve();

  async function take() {
    for (;;) {
      const time = now();
      tokens = Math.min(capacity, tokens + (time - updated) * perMs);
      updated = time;
      if (tokens >= 1) {
        tokens -= 1;
        return;
      }
      await sleep(Math.ceil((1 - tokens) / perMs));
    }
  }

  return {
    /** Resolves when the next call may go. */
    acquire(): Promise<void> {
      const turn = queue.then(take);
      queue = turn.catch(() => undefined);
      return turn;
    },
  };
}
