'use client';

import { useEffect, useRef } from 'react';

/**
 * Marks the element with data-offscreen while it is out of the viewport, and globals.css pauses
 * the animations inside it: an endless ring nobody sees keeps no frame busy.
 */
export function usePauseOffscreen<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  // Syncs the element's attribute with the browser's viewport (an external system).
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute('data-offscreen', !entry?.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return ref;
}
