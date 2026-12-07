'use client';

import { ErrorState } from '@/components/shared/ErrorState';

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className='mx-auto max-w-4xl p-4'>
      <ErrorState error={error} retry={retry} />
    </div>
  );
}
