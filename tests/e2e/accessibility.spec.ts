import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test } from '../fixtures/csp-guard';

// The home, a player's page and their progress, a comparison, the map catalog and a map's page in both themes and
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
  ['recientes', '/u/AlmeisZ/recientes'],
  ['recent', '/en/u/AlmeisZ/recientes'],
  ['progreso', '/u/AlmeisZ/progreso'],
  ['progress', '/en/u/AlmeisZ/progreso'],
  ['practica', '/u/AlmeisZ/practica'],
  ['practice', '/en/u/AlmeisZ/practica'],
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
      if (path.endsWith('/practica')) await expect(page.getByRole('heading').first()).toBeVisible();
      else if (/\/(cercanos|recientes)$/.test(path))
        await expect(page.getByRole('listitem').first()).toBeVisible();
      else if (path.endsWith('/progreso'))
        await expect(page.getByRole('slider').first()).toBeVisible();
      else if (path.includes('/u/')) await expect(page.getByRole('tab').first()).toBeVisible();
      // The comparison's maps stream in after the cards.
      if (path.includes('/comparar/')) await expect(page.locator('[aria-busy]')).toHaveCount(0);

      expect(await axeViolations(page)).toEqual([]);
    });
  }
}

// With "mi perfil" saved (osu!path 026): the header's avatar, its menu open, and "Eres tú".
for (const [name, path, menu] of [
  ['jugador con mi perfil', '/u/AlmeisZ', 'Mi perfil'],
  ['player with my profile', '/en/u/AlmeisZ', 'My profile'],
] as const) {
  for (const theme of THEMES) {
    test(`${name} has no axe violations in the ${theme} theme, with the menu open`, async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([{ name: 'osu-path-me', value: '33426458:AlmeisZ', url: baseURL! }]);
      await page.addInitScript((value) => window.localStorage.setItem('theme', value), theme);
      await page.goto(path);
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`));
      await expect(page.getByRole('tab').first()).toBeVisible();
      await page.getByRole('banner').getByRole('button', { name: 'AlmeisZ' }).click();
      await expect(page.getByRole('navigation', { name: menu })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    });
  }
}

async function axeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}
