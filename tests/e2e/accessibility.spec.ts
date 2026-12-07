import AxeBuilder from '@axe-core/playwright';

import { expect, test } from '../fixtures/csp-guard';

// The home, a player's page, a comparison, the map catalog and a map's page in both themes and
// languages, checked with axe against WCAG 2.2 A and AA. The osu! API answers from the AlmeisZ and
// SCT_WyZN snapshots (OSU_API_MOCK in playwright.config.ts).
const PAGES = [
  ['inicio', '/'],
  ['jugador', '/u/AlmeisZ'],
  ['comparar', '/comparar/AlmeisZ/SCT_WyZN'],
  ['home', '/en'],
  ['player', '/en/u/AlmeisZ'],
  ['cercanos', '/u/AlmeisZ/cercanos'],
  ['nearby', '/en/u/AlmeisZ/cercanos'],
  ['compare', '/en/comparar/AlmeisZ/SCT_WyZN'],
  ['mapas', '/mapas'],
  ['mapa', '/mapas/770300'],
  ['maps', '/en/mapas'],
  ['map', '/en/mapas/770300'],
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
      // The comparison's maps stream in after the cards.
      if (path.includes('/comparar/')) await expect(page.locator('[aria-busy]')).toHaveCount(0);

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
