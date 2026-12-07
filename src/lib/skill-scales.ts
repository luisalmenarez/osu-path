/*
 * The fixed scales of the player's range cards and radar (docs/design/mockups/jugador.html), and
 * of a map's radar on /mapas: the same ruler, so a map and a player compare at a glance.
 */
export const SCALES = {
  stars: { min: 3, max: 7 },
  bpm: { min: 120, max: 260 },
  length: { min: 0, max: 180 },
  accuracy: { min: 90, max: 100 },
} as const;
export type Scale = { min: number; max: number };

/** Where a value sits on a scale, from 0 to 1. */
export const onScale = (value: number, { min, max }: Scale) =>
  Math.min(1, Math.max(0, (value - min) / (max - min)));
