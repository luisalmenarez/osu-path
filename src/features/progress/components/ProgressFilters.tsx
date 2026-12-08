import Link from 'next/link';

import { cn } from '@/lib/utils';

type Option = { key: string; label: string; href: string; current: boolean };

/** One segmented control of links, like the player's tabs: the chosen one in pink. */
function Segmented({ label, options }: { label: string; options: Option[] }) {
  return (
    <nav
      aria-label={label}
      className='glass flex max-w-full self-start overflow-x-auto rounded-full border border-border p-1'
    >
      {options.map((option) => (
        <Link
          key={option.key}
          href={option.href}
          scroll={false}
          aria-current={option.current ? 'true' : undefined}
          className={cn(
            'inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-extrabold whitespace-nowrap no-underline focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none',
            option.current
              ? 'bg-primary text-primary-foreground shadow-[0_8px_24px_-10px_var(--glow-primary)]'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * The range and the rank the charts show, in one row above them. Plain links (?rango=7d,
 * ?puesto=global): the server draws the charts again, no JavaScript needed.
 */
export function ProgressFilters({
  range,
  scope,
}: {
  range: { label: string; options: Option[] };
  scope: { label: string; options: Option[] };
}) {
  return (
    <div className='flex flex-wrap items-center gap-3'>
      <Segmented label={range.label} options={range.options} />
      <Segmented label={scope.label} options={scope.options} />
    </div>
  );
}
