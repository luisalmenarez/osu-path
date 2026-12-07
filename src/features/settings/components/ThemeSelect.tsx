'use client';

import { useTheme } from 'next-themes';

import { useHydrated } from '@/hooks/use-hydrated';
import { cn } from '@/lib/utils';

const OPTIONS = [
  { value: 'system', label: 'Como el sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
] as const;

/** The theme picker: native radios, so keyboard and screen readers work as usual. */
export function ThemeSelect() {
  const { theme, setTheme } = useTheme();
  // The stored theme is only known in the browser: until then nothing is checked.
  const current = useHydrated() ? (theme ?? 'system') : undefined;

  return (
    <fieldset className='flex flex-col gap-3'>
      <legend className='mb-3 text-sm font-medium'>Tema</legend>
      <div className='grid gap-2 sm:grid-cols-3'>
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 text-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
              current === option.value && 'border-primary bg-muted',
            )}
          >
            <input
              type='radio'
              name='theme'
              value={option.value}
              checked={current === option.value}
              onChange={() => setTheme(option.value)}
              className='size-4 accent-primary'
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
