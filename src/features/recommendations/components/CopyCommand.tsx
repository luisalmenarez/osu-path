'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

/**
 * The download command of a list, one click away from the clipboard. On a phone only the button:
 * the command is too long for the width, and it runs on a computer anyway.
 */
export function CopyCommand({
  command,
  labels,
}: {
  command: string;
  labels: { copy: string; copied: string; failed: string };
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setState('copied');
    } catch {
      setState('failed'); // no permission, or no secure context
    }
  }

  return (
    <div className='flex max-w-full flex-wrap items-center gap-2.5'>
      <code className='hidden max-w-full overflow-x-auto rounded-full border border-border bg-muted px-3.5 py-2 font-mono text-xs whitespace-nowrap text-muted-foreground sm:block'>
        {command}
      </code>
      <button
        type='button'
        onClick={() => void copy()}
        className='inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-highlight px-[18px] text-[15px] font-extrabold text-highlight focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
      >
        {state === 'copied' ? (
          <Check aria-hidden className='size-4' />
        ) : (
          <Copy aria-hidden className='size-4' />
        )}
        {labels.copy}
      </button>
      <span role='status' className='text-sm font-bold text-muted-foreground'>
        {state === 'copied' ? labels.copied : null}
        {state === 'failed' ? labels.failed : null}
      </span>
    </div>
  );
}
