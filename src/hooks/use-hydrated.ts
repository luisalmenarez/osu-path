import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * False while the server renders and during hydration, true afterwards. For
 * what only the browser knows (the stored theme), without a mismatch between
 * the server's HTML and the first client render. No effect needed: React reads
 * the server snapshot while hydrating and the client one after.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
