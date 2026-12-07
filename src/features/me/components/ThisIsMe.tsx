import { BadgeCheck, UserRoundCheck } from 'lucide-react';

import { rememberMe } from '@/features/me/actions';
import type { Me } from '@/features/me/schema';

/**
 * On a player's card: "Este soy yo" keeps them as this browser's player (osu!path 026). On the
 * card of that player it says "Eres tú"; the header's menu is the way to stop being them.
 */
export function ThisIsMe({
  player,
  me,
  labels,
}: {
  player: Me;
  me: Me | null;
  labels: { thisIsMe: string; itsYou: string };
}) {
  if (me?.id === player.id) {
    return (
      <span className='inline-flex min-h-11 items-center gap-2 rounded-full border border-highlight bg-muted px-5 text-[15px] font-extrabold text-highlight'>
        <BadgeCheck aria-hidden className='size-[18px]' />
        {labels.itsYou}
      </span>
    );
  }
  return (
    <form action={rememberMe}>
      <input type='hidden' name='id' value={player.id} />
      <input type='hidden' name='name' value={player.name} />
      <button
        type='submit'
        className='inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-highlight px-5 text-[15px] font-extrabold text-highlight shadow-[0_10px_30px_-12px_var(--glow-highlight)] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
      >
        <UserRoundCheck aria-hidden className='size-[18px]' />
        {labels.thisIsMe}
      </button>
    </form>
  );
}
