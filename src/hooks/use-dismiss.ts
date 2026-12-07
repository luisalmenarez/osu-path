import { type RefObject, useEffect } from 'react';

/**
 * Closes a popup (the header's "mi perfil" menu) on a click or tap outside `area` and on Escape,
 * which also gives the focus back to `trigger`. Only listens while it is open.
 */
export function useDismiss({
  open,
  area,
  trigger,
  onClose,
}: {
  open: boolean;
  area: RefObject<HTMLElement | null>;
  trigger: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  // Syncs the document's pointer and keyboard events with the popup while it is open.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !area.current?.contains(event.target)) onClose();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      onClose();
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open, area, trigger, onClose]);
}
