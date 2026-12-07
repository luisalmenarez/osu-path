'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';

/** The download command of a list, on view and one click away from the clipboard. */
export function CopyCommand({ command }: { command: string }) {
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
    <div className='flex flex-col gap-2'>
      <code className='overflow-x-auto rounded-md bg-muted px-3 py-2 text-xs'>{command}</code>
      <div className='flex items-center gap-3'>
        <Button type='button' variant='outline' onClick={() => void copy()}>
          Copiar comando
        </Button>
        <span role='status' className='text-sm text-muted-foreground'>
          {state === 'copied' ? 'Copiado' : null}
          {state === 'failed' ? 'No se pudo copiar: selecciónalo y cópialo a mano.' : null}
        </span>
      </div>
    </div>
  );
}
