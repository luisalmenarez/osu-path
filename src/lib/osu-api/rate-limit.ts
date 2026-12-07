/**
 * At most `limit` calls in any `windowMs`: a caller past it waits until the oldest call in the
 * window leaves it. Callers take turns in order, so none is starved. One per client: in the app,
 * one per server instance (docs/decisions.md, osu!path 011).
 */
export function createRateLimiter(options: {
  limit: number;
  windowMs: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}) {
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? ((ms: number) => new Promise((done) => setTimeout(done, ms)));
  const starts: number[] = [];
  let queue: Promise<void> = Promise.resolve();

  async function take() {
    for (;;) {
      const time = now();
      while (starts.length > 0 && starts[0]! <= time - options.windowMs) starts.shift();
      if (starts.length < options.limit) {
        starts.push(time);
        return;
      }
      await sleep(starts[0]! + options.windowMs - time);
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
