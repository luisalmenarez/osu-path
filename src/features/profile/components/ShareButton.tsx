'use client';

import { Share2 } from 'lucide-react';
import { useState } from 'react';

/** On a phone, the system's share sheet; on a computer, the link to the clipboard. */
export function ShareButton({ title }: { title: string }) {
  const [message, setMessage] = useState('');

  async function share() {
    const url = `${window.location.origin}${window.location.pathname}`;
    if (window.matchMedia('(pointer: coarse)').matches && 'share' in navigator) {
      // Closing the sheet rejects the promise: that is a choice, not an error.
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Enlace copiado');
    } catch {
      setMessage('No se pudo copiar el enlace');
    }
  }

  return (
    <div className='flex items-center gap-3'>
      <button
        type='button'
        onClick={() => void share()}
        className='inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-border px-[18px] text-[15px] font-extrabold text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
      >
        <Share2 aria-hidden className='size-[18px]' />
        Compartir
      </button>
      <span role='status' className='text-sm font-bold text-muted-foreground'>
        {message}
      </span>
    </div>
  );
}
