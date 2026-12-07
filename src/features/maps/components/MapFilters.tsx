'use client';

import { SlidersHorizontal } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type FormEvent, useId, useState } from 'react';

import { cn } from '@/lib/utils';

/** A filter's choices: its URL value ("" for any) and label. */
type Choice = { value: string; label: string };
type Labels = {
  filters: string;
  stars: string;
  bpm: string;
  length: string;
  from: string;
  to: string;
  lengthHint: string;
  mods: string;
  skill: string;
  apply: string;
};

const field =
  'min-h-11 w-full min-w-0 rounded-2xl border border-border bg-muted px-3.5 text-[15px] font-bold text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none';
const title =
  'flex min-h-11 items-center gap-2.5 text-left font-heading text-xl font-semibold text-foreground';
const legend = 'mb-2 text-xs font-extrabold tracking-[.08em] text-muted-foreground uppercase';

function Range({
  name,
  label,
  values,
  labels,
  step,
  hint,
}: {
  name: [string, string];
  label: string;
  values: [string, string];
  labels: Pick<Labels, 'from' | 'to'>;
  step?: string;
  hint?: string;
}) {
  const hintId = useId();
  return (
    <fieldset aria-describedby={hint ? hintId : undefined}>
      <legend className={legend}>{label}</legend>
      <div className='grid grid-cols-2 gap-2'>
        {name.map((input, index) => (
          <input
            key={input}
            name={input}
            defaultValue={values[index]}
            aria-label={`${label}: ${index === 0 ? labels.from : labels.to}`}
            placeholder={index === 0 ? labels.from : labels.to}
            className={field}
            {...(step
              ? { type: 'number', step, min: 0, inputMode: 'decimal' as const }
              : { inputMode: 'numeric' as const, pattern: '\\d{1,2}:[0-5]\\d|\\d{1,4}' })}
          />
        ))}
      </div>
      {hint ? (
        <p id={hintId} className='mt-1.5 mb-0 text-xs font-semibold text-muted-foreground'>
          {hint}
        </p>
      ) : null}
    </fieldset>
  );
}

function Pills({
  name,
  label,
  choices,
  value,
}: {
  name: string;
  label: string;
  choices: Choice[];
  value: string;
}) {
  return (
    <fieldset>
      <legend className={legend}>{label}</legend>
      <div className='flex flex-wrap gap-2'>
        {choices.map((choice) => (
          <label key={choice.value} className='relative'>
            <input
              type='radio'
              name={name}
              value={choice.value}
              defaultChecked={choice.value === value}
              className='peer sr-only'
              onChange={(event) => event.currentTarget.form?.requestSubmit()}
            />
            <span className='inline-flex min-h-10 cursor-pointer items-center rounded-full border border-border bg-muted px-3.5 text-sm font-extrabold text-muted-foreground transition-colors peer-checked:border-transparent peer-checked:bg-primary peer-checked:text-primary-foreground peer-checked:shadow-[0_8px_24px_-10px_var(--glow-primary)] peer-focus-visible:ring-3 peer-focus-visible:ring-ring/60 hover:text-foreground'>
              {choice.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * The catalog's filters (docs/decisions.md, osu!path 024): a GET form, so it works without
 * JavaScript; with it, empty fields stay out of the URL and a mods or skill pill applies at once.
 * Folded on the phone behind a button with how many filters are on.
 */
export function MapFilters({
  action,
  values,
  mods,
  skills,
  active,
  labels,
}: {
  action: string;
  /** The URL's current values, as typed. */
  values: Record<string, string>;
  mods: Choice[];
  skills: Choice[];
  /** How many filters are on. */
  active: number;
  labels: Labels;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const panel = useId();
  const heading = (
    <>
      <SlidersHorizontal aria-hidden className='size-5 text-highlight' />
      {labels.filters}
      {active > 0 ? (
        <span className='grid size-6 place-items-center rounded-full bg-primary font-sans text-xs font-extrabold text-primary-foreground'>
          {active}
        </span>
      ) : null}
    </>
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (typeof value === 'string' && value.trim() !== '') query.set(key, value.trim());
    }
    if (values['orden']) query.set('orden', values['orden']);
    const text = query.toString();
    router.push(`${action}${text ? `?${text}` : ''}`, { scroll: false });
  }

  return (
    <div className='tile flex flex-col gap-4 p-5 min-[1001px]:sticky min-[1001px]:top-24'>
      {/* A heading on a wide screen, where the filters are always open; a toggle on the phone. */}
      <h2 className={cn(title, 'm-0 hidden min-[1001px]:flex')}>{heading}</h2>
      <button
        type='button'
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen(!open)}
        className={cn(
          title,
          'cursor-pointer rounded-full focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none min-[1001px]:hidden',
        )}
      >
        {heading}
      </button>
      <form
        id={panel}
        action={action}
        onSubmit={submit}
        // The key resets the uncontrolled fields when the URL changes ("Para mi nivel", "Quitar").
        key={JSON.stringify(values)}
        className={cn('flex-col gap-5', open ? 'flex' : 'hidden min-[1001px]:flex')}
      >
        <Range
          name={['min', 'max']}
          label={labels.stars}
          values={[values['min'] ?? '', values['max'] ?? '']}
          labels={labels}
          step='0.1'
        />
        <Range
          name={['bpm-min', 'bpm-max']}
          label={labels.bpm}
          values={[values['bpm-min'] ?? '', values['bpm-max'] ?? '']}
          labels={labels}
          step='1'
        />
        <Range
          name={['dur-min', 'dur-max']}
          label={labels.length}
          values={[values['dur-min'] ?? '', values['dur-max'] ?? '']}
          labels={labels}
          hint={labels.lengthHint}
        />
        <Pills name='mods' label={labels.mods} choices={mods} value={values['mods'] ?? ''} />
        <Pills
          name='habilidad'
          label={labels.skill}
          choices={skills}
          value={values['habilidad'] ?? ''}
        />
        <button
          type='submit'
          className='min-h-11 cursor-pointer rounded-full bg-primary px-5 text-[15px] font-extrabold text-primary-foreground shadow-[0_10px_30px_-10px_var(--glow-primary)] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
        >
          {labels.apply}
        </button>
      </form>
    </div>
  );
}
