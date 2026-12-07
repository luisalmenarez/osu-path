'use client';

import { ChevronDown, LogOut, Swords, UserRound, Users } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useId, useRef, useState } from 'react';

import { Avatar } from '@/components/shared/Avatar';
import { forgetMe } from '@/features/me/actions';
import { useDismiss } from '@/hooks/use-dismiss';
import { cn } from '@/lib/utils';

const item =
  'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-bold text-foreground no-underline hover:bg-muted focus-visible:bg-muted focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none';

/**
 * "Mi perfil" in the header (docs/decisions.md, osu!path 026): the player's avatar and name, which
 * open their pages and the way out. A disclosure, not an ARIA menu: links and one button, in the
 * tab order.
 */
export function MeMenu({
  name,
  avatarUrl,
  links,
  labels,
}: {
  name: string;
  avatarUrl: string;
  /** With the language already in. */
  links: { profile: string; nearby: string; compare: string };
  labels: { menu: string; profile: string; nearby: string; compare: string; forget: string };
}) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const area = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss({ open, area, trigger, onClose: close });

  const entries = [
    { href: links.profile, label: labels.profile, Icon: UserRound },
    { href: links.nearby, label: labels.nearby, Icon: Users },
    { href: links.compare, label: labels.compare, Icon: Swords },
  ];
  return (
    <div ref={area} className='relative'>
      <button
        ref={trigger}
        type='button'
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen(!open)}
        className='inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-border bg-muted p-1 text-sm font-extrabold text-foreground hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none aria-expanded:border-primary sm:pr-3'
      >
        <span className='rounded-full bg-brand p-[2px]'>
          <Avatar src={avatarUrl} name={name} size={30} />
        </span>
        <span className='max-w-[140px] truncate max-sm:sr-only'>{name}</span>
        <ChevronDown
          aria-hidden
          className={cn('hidden size-4 transition-transform sm:block', open && 'rotate-180')}
        />
      </button>
      <div
        id={panel}
        hidden={!open}
        className='absolute top-[calc(100%+10px)] right-0 z-30 w-[280px] max-sm:fixed max-sm:inset-x-4 max-sm:top-[68px] max-sm:w-auto animate-rise rounded-[22px] border border-border bg-popover p-2 text-popover-foreground shadow-[var(--tile-shadow),0_24px_60px_-24px_var(--glow-primary)]'
      >
        <nav aria-label={labels.menu}>
          <ul className='m-0 flex list-none flex-col gap-0.5 p-0'>
            {entries.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href} onClick={close} className={item}>
                  <Icon aria-hidden className='size-[18px] text-primary' />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <form action={forgetMe} onSubmit={close} className='mt-1 border-t border-border pt-1'>
          <button type='submit' className={cn(item, 'text-muted-foreground')}>
            <LogOut aria-hidden className='size-[18px]' />
            {labels.forget}
          </button>
        </form>
      </div>
    </div>
  );
}
