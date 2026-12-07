import { expect, test } from '../fixtures/csp-guard';

// Exploring the catalog (docs/decisions.md, osu!path 024), seeded by its migration: filter, share
// the filters in the URL, open a map. The osu! API answers from the AlmeisZ snapshot.
test('filters the catalog and opens a map', async ({ page }) => {
  await page.goto('/mapas');
  await expect(page.getByRole('heading', { level: 1, name: 'Explora mapas' })).toBeVisible();
  const results = page.getByRole('list', { name: 'Mapas del catálogo' });
  await expect(results.getByRole('listitem').first()).toBeVisible();

  // A mods pill applies at once; the ranges, with the button.
  await page.getByRole('group', { name: 'Mods' }).getByText('DT', { exact: true }).click();
  await expect(page).toHaveURL(/\?mods=dt$/);
  await page.getByRole('textbox', { name: 'Duración: Hasta' }).fill('1:30');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page).toHaveURL(/\?dur-max=1%3A30&mods=dt$/);
  await page.getByRole('link', { name: 'pp', exact: true }).click();
  await expect(page).toHaveURL(/orden=pp/);

  const first = results.getByRole('listitem').first();
  await expect(first.getByText(/^DT( [A-Z]{2})*$/)).toBeVisible();
  // The shared link opens with the same filters.
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Duración: Hasta' })).toHaveValue('1:30');

  const title = await first.locator('.truncate').first().innerText();
  await first.getByRole('link').click();
  await expect(page).toHaveURL(/\/mapas\/\d+\?b=\d+&m=DT/);
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(
    page
      .getByRole('link', { name: /^DT( [A-Z]{2})* [\d,]+★ con mods$/ })
      .and(page.locator('[aria-current="true"]')),
  ).toBeVisible();
  await expect(page.getByRole('img', { name: /^Radar del mapa: aim/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver en osu!' })).toHaveAttribute(
    'href',
    /^https:\/\/osu\.ppy\.sh\/beatmapsets\/\d+#osu\/\d+$/,
  );
});

test('a map with tops lists the players and their pp', async ({ page }) => {
  await page.goto('/en/mapas/770300');
  await expect(page.getByRole('heading', { level: 1, name: 'Monochrome Butterfly' })).toBeVisible();
  const tops = page.getByRole('region', { name: 'In the tops' }).getByRole('listitem');
  await expect(tops.first()).toContainText(/\d+\spp$/);
  await expect(tops.filter({ hasText: 'AlmeisZ' }).getByRole('link')).toHaveAttribute(
    'href',
    '/en/u/AlmeisZ',
  );
});

test('"Para mi nivel" applies the comfort range of the player searched for', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Escribe tu usuario de osu!' }).fill('AlmeisZ');
  await page.getByRole('button', { name: 'Ver mi ruta' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'AlmeisZ' })).toBeVisible();

  await page.getByRole('link', { name: 'Mapas', exact: true }).click();
  await page.getByRole('link', { name: /^Para mi nivel/ }).click();
  await expect(page).toHaveURL(/\?min=[\d.]+&max=[\d.]+&bpm-min=\d+.*&mods=dt$/);
  await expect(page.getByRole('radio', { name: 'DT' })).toBeChecked();
});

test('a set outside the catalog says so and links to osu!', async ({ page }) => {
  await page.goto('/mapas/1');
  await expect(page.getByRole('heading', { name: 'Aún no tenemos este mapa' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver en osu!' })).toHaveAttribute(
    'href',
    'https://osu.ppy.sh/beatmapsets/1',
  );
});
