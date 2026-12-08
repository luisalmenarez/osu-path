import type { ReactNode } from 'react';

/**
 * A control a page puts on a map, such as the practice list's "Practicar" (docs/decisions.md,
 * osu!path 033): the features that draw maps take it without importing the feature that makes
 * it. `mods` is canonical ("" or "DTHD").
 */
export type MapSlot = (map: {
  beatmapId: number;
  setId: number;
  mods: string;
  title: string;
  artist: string;
  version: string;
}) => ReactNode;
