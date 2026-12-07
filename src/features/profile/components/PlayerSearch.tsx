import { Search } from 'lucide-react';

import { ROUTES } from '@/config/routes';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { type Locale, localePath } from '@/lib/i18n/locales';

/**
 * The search: a plain GET form to /u, which takes a username or a profile link and redirects to
 * the player. Big on the home page ("Ver mi ruta"), compact in the player's header. In English
 * it goes to /en/u.
 */
export function PlayerSearch({ variant, locale }: { variant: 'hero' | 'header'; locale: Locale }) {
  const { t } = getDictionary(locale);
  const action = localePath(locale, ROUTES.player);
  if (variant === 'header') {
    return (
      <form
        role='search'
        action={action}
        className='relative order-last flex w-full sm:order-none sm:w-auto sm:max-w-[440px] sm:flex-[1_1_260px]'
      >
        <label htmlFor='buscar-jugador' className='sr-only'>
          {t.search.headerLabel}
        </label>
        <Search
          aria-hidden
          className='pointer-events-none absolute top-[13px] left-4 size-[18px] text-muted-foreground'
        />
        <input
          id='buscar-jugador'
          name='usuario'
          required
          maxLength={200}
          placeholder={t.search.headerPlaceholder}
          className='min-h-11 flex-1 rounded-full border border-border bg-muted pr-4 pl-11 text-[15px] font-semibold text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
        />
      </form>
    );
  }
  return (
    <form
      role='search'
      action={action}
      className='gradient-border flex max-w-[560px] items-center gap-2 rounded-full p-1.5 shadow-[var(--tile-shadow),0_20px_60px_-24px_var(--glow-primary)] has-focus-visible:ring-3 has-focus-visible:ring-ring/60'
    >
      <label htmlFor='usuario' className='sr-only'>
        {t.search.label}
      </label>
      <Search aria-hidden className='ml-4 size-5 shrink-0 text-muted-foreground' />
      <input
        id='usuario'
        name='usuario'
        required
        maxLength={200}
        placeholder={t.search.placeholder}
        className='min-h-[52px] min-w-0 flex-1 bg-transparent text-lg font-bold text-foreground outline-none placeholder:text-muted-foreground'
      />
      <button
        type='submit'
        className='min-h-[52px] shrink-0 cursor-pointer rounded-full bg-primary px-[26px] text-[17px] font-extrabold text-primary-foreground shadow-[0_10px_30px_-10px_var(--glow-primary)] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
      >
        {t.search.submit}
      </button>
    </form>
  );
}
