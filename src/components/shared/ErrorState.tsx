'use client';

import { TriangleAlert } from 'lucide-react';

import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { useReportError } from '@/hooks/use-report-error';

interface ErrorStateProps {
  /** The value an error boundary received: not always an Error. */
  error: unknown;
  retry: () => void;
}

/** The digest Next gives a server error, which matches the server's log entry. */
function digestOf(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('digest' in error)) return undefined;
  return typeof error.digest === 'string' ? error.digest : undefined;
}

/**
 * What an error boundary shows, after reporting the error: what happened, what to do and, for a server
 * error, a code to quote. Never the error's own message: in production it
 * could carry internal details.
 */
export function ErrorState({ error, retry }: ErrorStateProps) {
  // To Sentry, from error.tsx and global-error.tsx alike.
  useReportError(error);
  const digest = digestOf(error);
  return (
    <EmptyState
      icon={TriangleAlert}
      title='Algo salió mal'
      description={
        digest
          ? `No pudimos cargar esta página. Intenta de nuevo; si sigue fallando, comparte este código: ${digest}.`
          : 'No pudimos cargar esta página. Intenta de nuevo en unos segundos.'
      }
      action={<Button onClick={retry}>Intentar de nuevo</Button>}
    />
  );
}
