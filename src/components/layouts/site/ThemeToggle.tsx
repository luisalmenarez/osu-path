'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

import { useHydrated } from '@/hooks/use-hydrated';

/** Dark and light, one click apart. The stored theme is only known in the browser. */
export function ThemeToggle({ labels }: { labels: { toLight: string; toDark: string } }) {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = !useHydrated() || resolvedTheme !== 'light';
  return (
    <button
      type='button'
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={dark ? labels.toLight : labels.toDark}
      className='grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-border bg-muted text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
    >
      {dark ? <Moon aria-hidden className='size-5' /> : <Sun aria-hidden className='size-5' />}
    </button>
  );
}
