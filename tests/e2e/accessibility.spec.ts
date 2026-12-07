import AxeBuilder from '@axe-core/playwright';

import { expect, test } from '../fixtures/csp-guard';

// The home and a player's page in both themes, checked with axe against WCAG 2.2 A and AA. The
// osu! API answers from the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts).
const PAGES = [
  ['inicio', '/'],
  ['jugador', '/u/AlmeisZ'],
  ['home', '/en'],
  ['player', '/en/u/AlmeisZ'],
  ['cercanos', '/u/AlmeisZ/cercanos'],
  ['nearby', '/en/u/AlmeisZ/cercanos'],
] as const;
const THEMES = ['dark', 'light'] as const;

// Without motion: the entrance animations start transparent, and axe would measure that frame.
test.use({ reducedMotion: 'reduce' });

for (const [name, path] of PAGES) {
  for (const theme of THEMES) {
    test(`${name} has no axe violations in the ${theme} theme`, async ({ page }) => {
      // next-themes reads its choice from localStorage before the first paint.
      await page.addInitScript((value) => window.localStorage.setItem('theme', value), theme);
      await page.goto(path);
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`));
      if (path.endsWith('/cercanos'))
        await expect(page.getByRole('listitem').first()).toBeVisible();
      else if (path.includes('/u/')) await expect(page.getByRole('tab').first()).toBeVisible();

      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const found = violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
      );
      expect(found).toEqual([]);
    });
  }
}
