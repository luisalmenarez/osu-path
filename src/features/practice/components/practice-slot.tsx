import type { ReactNode } from 'react';

import type { PracticeContext } from '@/features/practice/practice-data';
import { practiceKey } from '@/features/practice/rules';
import type { MapSlot } from '@/lib/map-slot';

import { PracticeButton } from './PracticeButton';

/**
 * The "Practicar" button of each map on a page, with who "mi perfil" is and what they saved.
 * `claim` is the page's "Este soy yo"; `large` matches a page's big buttons.
 */
export function practiceSlot(
  context: PracticeContext,
  { claim, large }: { claim?: ReactNode; large?: boolean } = {},
): MapSlot {
  return function PracticeSlot({ beatmapId, setId, mods, title, artist, version }) {
    // Only what the button saves reaches the browser, whatever the page's map carries.
    const map = { beatmapId, setId, mods, title, artist, version };
    return (
      <PracticeButton
        target={map}
        meId={context.meId}
        saved={context.mode === 'local' ? null : context.saved.includes(practiceKey(map))}
        claim={claim}
        large={large}
      />
    );
  };
}
