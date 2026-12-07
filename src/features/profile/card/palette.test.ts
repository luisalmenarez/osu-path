import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { PALETTE } from './palette';

const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
const dark = css.slice(css.indexOf('.dark {'), css.indexOf('}', css.indexOf('.dark {')));
const token = (name: string) => new RegExp(`--${name}:\\s*([^;]+);`).exec(dark)?.[1]?.trim();
const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

describe('PALETTE', () => {
  it('has the dark theme tokens of globals.css', () => {
    const { art: _art, ...tokens } = PALETTE; // --art is the same in both themes, in :root
    for (const [name, value] of Object.entries(tokens)) {
      expect([name, token(kebab(name))]).toEqual([name, value]);
    }
    expect(css).toContain(`--art: ${PALETTE.art};`);
  });
});
