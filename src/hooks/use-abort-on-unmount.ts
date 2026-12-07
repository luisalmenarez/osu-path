import { useEffect, useRef } from 'react';

/**
 * A new AbortSignal per run (aborting the run before it), aborted too when the component leaves
 * the page. For work the browser keeps doing after a click, like a queue of downloads.
 */
export function useAbortOnUnmount() {
  const current = useRef<AbortController | null>(null);

  // Syncs the browser's in-flight requests with the component's life: leaving (another tab of the
  // lists, another page) cancels them instead of downloading for a view that's gone.
  useEffect(() => {
    const runs = current;
    return () => runs.current?.abort();
  }, []);

  return {
    start(): AbortSignal {
      current.current?.abort();
      current.current = new AbortController();
      return current.current.signal;
    },
    abort: () => current.current?.abort(),
  };
}
