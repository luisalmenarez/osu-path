import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

/** Whether a server error reached the boundary: Next gives those a digest. */
export function hasDigest(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'digest' in error;
}

/**
 * Syncs an error boundary with Sentry (an external service): sends the error
 * once per error. A server error arrives with a digest and was already
 * reported on the server (onRequestError), so it is skipped here. Without
 * SENTRY_DSN, Sentry was never started and this does nothing. Nothing to
 * clean up: a sent report can't be taken back.
 */
export function useReportError(error: unknown): void {
  useEffect(() => {
    if (hasDigest(error)) return;
    Sentry.captureException(error);
  }, [error]);
}
