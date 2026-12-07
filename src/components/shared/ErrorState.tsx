'use client';

import { TriangleAlert } from 'lucide-react';

import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { usePageLocale } from '@/hooks/use-page-locale';
import { useReportError } from '@/hooks/use-report-error';
import { getDictionary } from '@/lib/i18n/dictionaries';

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
  const { t } = getDictionary(usePageLocale());
  return (
    <EmptyState
      icon={TriangleAlert}
      title={t.errors.title}
      description={digest ? t.errors.textWithCode(digest) : t.errors.text}
      action={<Button onClick={retry}>{t.errors.retry}</Button>}
    />
  );
}
