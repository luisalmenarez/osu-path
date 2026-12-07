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
}): RateLimiter {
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

/** What a limiter does: resolve when the next call may go. */
export type RateLimiter = { acquire(): Promise<void> };

/**
 * How long a call waits after reserving its slot in a shared bucket: nothing while the bucket had
 * a token left, or until the debt it left behind refills (`tokensLeft` below 0).
 */
export const reservationWait = (tokensLeft: number, perMs: number) =>
  tokensLeft >= 0 ? 0 : Math.ceil(-tokensLeft / perMs);

/**
 * The same bucket, shared by every server instance (docs/decisions.md, osu!path 016): `reserve`
 * takes a token in one atomic step (going into debt when there is none) and answers the tokens
 * left; the call waits for its debt to refill. If the store fails, the call falls back to the
 * instance's own bucket, so osu!path keeps answering, at the old per-instance pace.
 */
export function createSharedRateLimiter(options: {
  reserve: () => Promise<number>;
  perMs: number;
  fallback: RateLimiter;
  onError: (error: unknown) => void;
  sleep?: (ms: number) => Promise<void>;
}): RateLimiter {
  const sleep = options.sleep ?? ((ms: number) => new Promise((done) => setTimeout(done, ms)));
  return {
    async acquire() {
      let tokensLeft: number;
      try {
        tokensLeft = await options.reserve();
      } catch (error) {
        options.onError(error);
        return options.fallback.acquire();
      }
      const wait = reservationWait(tokensLeft, options.perMs);
      if (wait > 0) await sleep(wait);
    },
  };
}
