import type { Page } from '@playwright/test';

import { expect, test } from '../fixtures/csp-guard';

// "Mi perfil", the breadcrumbs and a player's tabs (docs/decisions.md, osu!path 026). The osu! API
// answers from the AlmeisZ and SCT_WyZN snapshots (OSU_API_MOCK in playwright.config.ts).

const header = (page: Page) => page.getByRole('banner');
const meButton = (page: Page) => header(page).getByRole('button', { name: 'AlmeisZ' });
const breadcrumb = (page: Page) => page.getByRole('navigation', { name: 'Migas de pan' });
const tabs = (page: Page, name = 'AlmeisZ') =>
  page.getByRole('navigation', { name: `Secciones de ${name}` });

async function openMenu(page: Page) {
  await meButton(page).click();
  await expect(meButton(page)).toHaveAttribute('aria-expanded', 'true');
  return page.getByRole('navigation', { name: 'Mi perfil' });
}

test('"Este soy yo" puts the player in the header, the menu leads to their pages and they can leave', async ({
  page,
}) => {
  await page.goto('/u/AlmeisZ');
  await expect(meButton(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Este soy yo' }).click();
  await expect(page.getByText('Eres tú', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Este soy yo' })).toHaveCount(0);
  await expect(meButton(page)).toBeVisible();

  // Escape closes the menu and gives the focus back.
  await openMenu(page);
  await page.keyboard.press('Escape');
  await expect(meButton(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(meButton(page)).toBeFocused();

  await (await openMenu(page)).getByRole('link', { name: 'Cercanos y meta' }).click();
  await expect(page).toHaveURL(/\/u\/AlmeisZ\/cercanos$/);
  // Past the loading page: the page's own header replaces its header, open menu included.
  await expect(page.getByRole('heading', { level: 1, name: 'AlmeisZ' })).toBeVisible();

  await (await openMenu(page)).getByRole('link', { name: 'Compararme con…' }).click();
  await expect(page).toHaveURL(/\/comparar\?a=AlmeisZ$/);
  await expect(page.getByLabel('Primer jugador')).toHaveValue('AlmeisZ');

  // On another player's card the button is there; "Para mi nivel" reads "mi perfil".
  await page.goto('/u/SCT_WyZN');
  await expect(page.getByRole('button', { name: 'Este soy yo' })).toBeVisible();
  await page.goto('/mapas');
  await expect(page.getByText('Con el rango cómodo de AlmeisZ')).toBeVisible();

  await (await openMenu(page)).getByRole('link', { name: 'Mi perfil' }).click();
  await expect(page).toHaveURL(/\/u\/AlmeisZ$/);
  // Past the loading page, whose header is another one.
  await expect(page.getByRole('heading', { level: 1, name: 'AlmeisZ' })).toBeVisible();
  await openMenu(page);
  await header(page).getByRole('button', { name: 'Dejar de ser este jugador' }).click();
  await expect(meButton(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Este soy yo' })).toBeVisible();
});

test("a player's pages share their tabs and the breadcrumbs say where you are", async ({
  page,
}) => {
  await page.goto('/u/AlmeisZ');
  await expect(breadcrumb(page).getByRole('link')).toHaveText(['Inicio']);
  await expect(breadcrumb(page).locator('[aria-current="page"]')).toHaveText('AlmeisZ');
  await expect(tabs(page).getByRole('link', { name: 'Resumen' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await tabs(page).getByRole('link', { name: 'Cercanos y meta' }).click();
  await expect(page).toHaveURL(/\/u\/AlmeisZ\/cercanos$/);
  await expect(tabs(page).getByRole('link', { name: 'Cercanos y meta' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(breadcrumb(page).getByRole('link')).toHaveText(['Inicio', 'AlmeisZ']);
  await expect(breadcrumb(page).locator('[aria-current="page"]')).toHaveText('Cercanos y meta');
  // Without the loose "Volver al perfil": the tabs and the breadcrumbs lead back.
  await expect(page.getByRole('link', { name: 'Volver al perfil' })).toHaveCount(0);

  // The same steps for search engines.
  const data = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}',
  ) as { '@type': string; itemListElement: { position: number; name: string; item: string }[] };
  expect(data['@type']).toBe('BreadcrumbList');
  expect(data.itemListElement.map(({ position, name }) => [position, name])).toEqual([
    [1, 'Inicio'],
    [2, 'AlmeisZ'],
    [3, 'Cercanos y meta'],
  ]);
  expect(data.itemListElement[2]?.item).toMatch(/^https?:\/\/[^/]+\/u\/AlmeisZ\/cercanos$/);

  await tabs(page).getByRole('link', { name: 'Comparar' }).click();
  await expect(page).toHaveURL(/\/comparar\?a=AlmeisZ$/);
  await page.getByLabel('Segundo jugador').fill('SCT_WyZN');
  await page.getByRole('button', { name: 'Comparar', exact: true }).click();
  await expect(page).toHaveURL(/\/comparar\/AlmeisZ\/SCT_WyZN$/);
  await expect(breadcrumb(page).getByRole('link')).toHaveText(['Inicio', 'Comparar']);
  await expect(breadcrumb(page).locator('[aria-current="page"]')).toHaveText('AlmeisZ vs SCT_WyZN');
  await tabs(page).getByRole('link', { name: 'Resumen' }).click();
  await expect(page).toHaveURL(/\/u\/AlmeisZ$/);
});

test("a map's breadcrumbs lead back to the catalog", async ({ page }) => {
  await page.goto('/mapas/770300');
  await expect(breadcrumb(page).getByRole('link')).toHaveText(['Inicio', 'Mapas']);
  await expect(breadcrumb(page).locator('[aria-current="page"]')).toHaveText(
    'Monochrome Butterfly',
  );
  await breadcrumb(page).getByRole('link', { name: 'Mapas' }).click();
  await expect(page).toHaveURL(/\/mapas$/);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the breadcrumbs are only the way up, and nothing overflows', async ({ page }) => {
    await page.goto('/u/AlmeisZ/cercanos');
    const visible = breadcrumb(page).getByRole('link').filter({ visible: true });
    await expect(visible).toHaveText(['AlmeisZ']);
    await expect(breadcrumb(page).locator('[aria-current="page"]')).toBeHidden();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(390);
  });
});

test.describe('in English', () => {
  test.use({ locale: 'en-US' });

  test('the tabs, the breadcrumbs and "mi perfil" speak English', async ({ page }) => {
    await page.goto('/en/u/AlmeisZ/cercanos');
    const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(crumbs.getByRole('link')).toHaveText(['Home', 'AlmeisZ']);
    await expect(crumbs.locator('[aria-current="page"]')).toHaveText('Nearby and goal');
    const pages = page.getByRole('navigation', { name: "AlmeisZ's pages" });
    await expect(pages.getByRole('link')).toHaveText([
      'Summary',
      'Nearby and goal',
      'Recent',
      'Progress',
      'Practice',
      'Compare',
    ]);

    await pages.getByRole('link', { name: 'Summary' }).click();
    await page.getByRole('button', { name: 'This is me' }).click();
    await expect(page.getByText("That's you", { exact: true })).toBeVisible();
    await meButton(page).click();
    const menu = page.getByRole('navigation', { name: 'My profile' });
    await expect(menu.getByRole('link')).toHaveText([
      'My profile',
      'Nearby and goal',
      'Compare me with…',
    ]);
    await expect(menu.getByRole('link', { name: 'Nearby and goal' })).toHaveAttribute(
      'href',
      '/en/u/AlmeisZ/cercanos',
    );
  });
});
