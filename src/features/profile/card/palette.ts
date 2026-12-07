/* eslint-disable no-restricted-syntax -- next/og draws without CSS, so it can't read the tokens'
   variables: these are the dark theme's values, and palette.test.ts keeps them equal to .dark in
   src/app/globals.css. */

/** The dark theme's tokens, for the card image: it is always dark, whatever the site's theme. */
export const PALETTE = {
  background: '#0c0a14',
  foreground: '#f5f2fb',
  card: '#15121f',
  muted: '#1e1a2c',
  mutedForeground: '#aba4c0',
  primary: '#ff5ea8',
  primaryForeground: '#1a0b14',
  highlight: '#3dd6f5',
  gradientMid: '#a98bff',
  border: 'rgba(255, 255, 255, 0.08)',
  glowPrimary: 'rgba(255, 94, 168, 0.5)',
  glowHighlight: 'rgba(61, 214, 245, 0.35)',
  art: '#120f1c',
} as const;

/** Each tone of the card's figures and chips. */
export const TONES = {
  primary: PALETTE.primary,
  highlight: PALETTE.highlight,
  muted: PALETTE.mutedForeground,
} as const;

/** Pink to cyan through violet, like .text-gradient. */
export const BRAND_TEXT = `linear-gradient(90deg, ${PALETTE.primary}, ${PALETTE.gradientMid}, ${PALETTE.highlight})`;
/** Pink to cyan, like .bg-brand. */
export const BRAND = `linear-gradient(140deg, ${PALETTE.primary}, ${PALETTE.highlight})`;
