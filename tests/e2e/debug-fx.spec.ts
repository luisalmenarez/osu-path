import type { Page } from '@playwright/test';

import { expect, test } from '../fixtures/csp-guard';

/** The layers of the body's background: the ambient lights and the grain (globals.css). */
const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundImage);

// ?fx= turns effects off to find which one flickers on a given screen (docs/DESIGN.md), and
// changes nothing for whoever opens the page without it.
test('without ?fx the page keeps every effect', async ({ page }) => {
  await page.goto('/u/AlmeisZ');
  await expect(page.getByRole('banner')).toBeVisible();
  expect(await page.locator('html').getAttribute('class')).not.toMatch(/\bfx-/);
  expect(await background(page)).toMatch(/radial-gradient.*grain/);
  await expect(page.getByRole('banner')).toHaveCSS('position', 'sticky');
});

test('?fx turns off only the effects it names, and ignores unknown ones', async ({ page }) => {
  await page.goto('/u/AlmeisZ?fx=nograin,noblur,nosuch');
  const banner = page.getByRole('banner');
  await expect(banner).toBeVisible();
  await expect(page.locator('html')).toHaveClass(/\bfx-nograin\b/);
  await expect(page.locator('html')).toHaveClass(/\bfx-noblur\b/);
  expect(await page.locator('html').getAttribute('class')).not.toMatch(/fx-nosuch|fx-nosticky/);
  expect(await background(page)).toContain('radial-gradient');
  expect(await background(page)).not.toContain('grain');
  await expect(banner).toHaveCSS('backdrop-filter', 'none');
  await expect(banner).toHaveCSS('position', 'sticky');
});

test('?fx=none turns every effect off', async ({ page }) => {
  await page.goto('/u/AlmeisZ?fx=none');
  const banner = page.getByRole('banner');
  await expect(banner).toBeVisible();
  for (const name of ['nograin', 'noambient', 'noblur', 'nosticky', 'noanim', 'no3d'])
    await expect(page.locator('html')).toHaveClass(new RegExp(`\\bfx-${name}\\b`));
  expect(await background(page)).toBe('none, none, none, none, none');
  await expect(banner).toHaveCSS('position', 'relative');
  // Only what is shown: while the page streams, React keeps a hidden copy of what comes next.
  await expect(banner.locator('.animate-approach')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('[data-fx~="3d"]').filter({ visible: true })).toHaveCSS(
    'transform',
    'none',
  );
});
