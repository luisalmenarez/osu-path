'use client';

import './globals.css';

import { ErrorState } from '@/components/shared/ErrorState';

/**
 * Replaces the root layout when that layout itself fails, so it brings its own
 * <html>, <body> and styles. It follows the system's theme: the app's theme
 * provider isn't here.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang='es-CO'>
      <body>
        <title>Algo salió mal</title>
        <main className='mx-auto flex min-h-dvh max-w-4xl items-center p-4'>
          <ErrorState error={error} retry={retry} />
        </main>
      </body>
    </html>
  );
}
