import type { ComponentProps } from 'react';

/**
 * A link out of the site (osu!, a mirror): a new tab that can't reach back to this page and isn't
 * told where the player came from, and says so to screen readers.
 */
export function NewTabLink({
  newTab,
  children,
  ...props
}: Omit<ComponentProps<'a'>, 'target' | 'rel'> & { newTab: string }) {
  return (
    <a {...props} target='_blank' rel='noopener noreferrer'>
      {children}
      <span className='sr-only'> {newTab}</span>
    </a>
  );
}
