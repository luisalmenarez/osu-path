import { Swords } from 'lucide-react';

import { ROUTES } from '@/config/routes';
import type { Messages } from '@/lib/i18n/dictionaries';
import { localePath } from '@/lib/i18n/locales';

const input =
  'min-h-11 min-w-0 flex-1 rounded-full border border-border bg-muted px-4 text-[15px] font-semibold text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none';
const submit =
  'min-h-11 shrink-0 cursor-pointer rounded-full bg-primary px-5 text-[15px] font-extrabold text-primary-foreground shadow-[0_10px_30px_-10px_var(--glow-primary)] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none';

/**
 * The way into a comparison: a plain GET form to /comparar, which redirects to /comparar/a/b. On a
 * player's page, "Compararme con…" with the player already in; on /comparar, both players.
 */
export function CompareSearch({
  first,
  firstDefault,
  messages,
}: {
  first?: string;
  /** On /comparar?a=…, the first player already typed in the two-player form. */
  firstDefault?: string;
  messages: Messages;
}) {
  const { t, locale } = messages;
  const action = localePath(locale, ROUTES.compare);
  if (first !== undefined) {
    return (
      <form
        action={action}
        aria-labelledby='comparar-titulo'
        className='tile flex animate-rise flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-4'
      >
        <h2
          id='comparar-titulo'
          className='m-0 flex shrink-0 items-center gap-2.5 font-sans text-[17px] font-extrabold'
        >
          <span className='grid size-9 place-items-center rounded-full bg-brand text-primary-foreground shadow-[0_0_18px_var(--glow-primary)]'>
            <Swords aria-hidden className='size-[18px]' />
          </span>
          {t.compare.self.title}
        </h2>
        <input type='hidden' name='a' value={first} />
        <div className='flex flex-1 gap-2'>
          <label htmlFor='comparar-con' className='sr-only'>
            {t.compare.self.label}
          </label>
          <input
            id='comparar-con'
            name='b'
            required
            maxLength={200}
            placeholder={t.compare.self.placeholder}
            className={input}
          />
          <button type='submit' className={submit}>
            {t.compare.self.submit}
          </button>
        </div>
      </form>
    );
  }
  return (
    <form
      action={action}
      className='gradient-border flex w-full max-w-[640px] flex-col gap-3 text-left rounded-[28px] p-5 shadow-[var(--tile-shadow),0_20px_60px_-24px_var(--glow-primary)] sm:flex-row sm:items-end'
    >
      {(['a', 'b'] as const).map((name) => (
        <div key={name} className='flex min-w-0 flex-1 flex-col gap-1.5'>
          <label htmlFor={`comparar-${name}`} className='text-sm font-extrabold'>
            {name === 'a' ? t.compare.form.first : t.compare.form.second}
          </label>
          <input
            id={`comparar-${name}`}
            name={name}
            required
            maxLength={200}
            defaultValue={name === 'a' ? firstDefault : undefined}
            className={input}
          />
        </div>
      ))}
      <button type='submit' className={submit}>
        {t.compare.form.submit}
      </button>
    </form>
  );
}
