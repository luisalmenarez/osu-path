import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  /** What to do next: a link or a button. */
  action?: ReactNode;
}

/** A view with nothing to show yet, or one that failed: what happened and what to do. */
export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <section className='flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-12 text-center'>
      <Icon aria-hidden className='size-8 text-muted-foreground' />
      <h2 className='text-base font-semibold'>{title}</h2>
      <p className='max-w-sm text-sm text-muted-foreground'>{description}</p>
      {action}
    </section>
  );
}
