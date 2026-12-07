'use client';

import { Share2 } from 'lucide-react';
import { useRef, useState } from 'react';

/**
 * On a phone, the system's share sheet with the card's image when the browser can share files,
 * or with the link when it can't; on a computer, the link to the clipboard.
 */
export function ShareButton({
  title,
  cardUrl,
  fileName,
  labels,
}: {
  title: string;
  cardUrl: string;
  fileName: string;
  labels: { share: string; linkCopied: string; linkFailed: string; tapAgain: string };
}) {
  const [message, setMessage] = useState('');
  // The image, once fetched: a second tap shares it without waiting.
  const card = useRef<File | null>(null);

  async function cardFile(): Promise<File | null> {
    if (card.current) return card.current;
    try {
      const response = await fetch(cardUrl);
      if (!response.ok) return null;
      card.current = new File([await response.blob()], fileName, { type: 'image/png' });
      return card.current;
    } catch {
      return null;
    }
  }

  async function shareOnPhone(url: string) {
    const file = await cardFile();
    const withFile = file !== null && navigator.canShare?.({ files: [file] }) === true;
    try {
      await navigator.share(withFile ? { title, url, files: [file] } : { title, url });
      setMessage('');
    } catch (error) {
      // Closing the sheet is a choice, not an error. Some browsers only share right after the
      // tap, and the image took longer: it is ready now, for the next tap.
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        setMessage(labels.tapAgain);
      }
    }
  }

  async function share() {
    const url = `${window.location.origin}${window.location.pathname}`;
    if (window.matchMedia('(pointer: coarse)').matches && 'share' in navigator) {
      await shareOnPhone(url);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage(labels.linkCopied);
    } catch {
      setMessage(labels.linkFailed);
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
        {labels.share}
      </button>
      <span role='status' className='text-sm font-bold text-muted-foreground'>
        {message}
      </span>
    </div>
  );
}
