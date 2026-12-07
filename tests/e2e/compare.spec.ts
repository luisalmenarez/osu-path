import { expect, test } from '../fixtures/csp-guard';

// Two players side by side. The osu! API answers from the AlmeisZ and SCT_WyZN snapshots
// (OSU_API_MOCK in playwright.config.ts).

test('compares the player with another one chosen from their profile', async ({ page }) => {
  await page.goto('/u/AlmeisZ');
  await page.getByRole('textbox', { name: 'Usuario o link de otro jugador' }).fill('SCT_WyZN');
  await page.getByRole('button', { name: 'Comparar', exact: true }).click();

  await expect(page).toHaveURL(/\/comparar\/AlmeisZ\/SCT_WyZN$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('AlmeisZ vs SCT_WyZN');
  await expect(page.getByRole('heading', { name: 'AlmeisZ', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'SCT_WyZN', exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: /^AlmeisZ: Radar/ })).toBeVisible();
  await expect(page.getByText('El aim pesa 3 puntos más en AlmeisZ que en SCT_WyZN')).toBeVisible();
  await expect(page.getByText('AlmeisZ juega 32 BPM más lento que SCT_WyZN')).toBeVisible();
  await expect(page.getByText('Puesto global #290.872')).toBeVisible();

  const maps = page.getByRole('region', { name: 'Mapas de SCT_WyZN que AlmeisZ no ha jugado' });
  await expect(maps.getByRole('link').first()).toBeVisible();
  await expect(maps.getByText(/^#\d+ en su top$/).first()).toBeVisible();
});

test('compares any two players from the header', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Comparar' }).click();
  await expect(page).toHaveURL(/\/comparar$/);
  await page.getByLabel('Primer jugador').fill('SCT_WyZN');
  await page.getByLabel('Segundo jugador').fill('https://osu.ppy.sh/users/33426458');
  await page.getByRole('button', { name: 'Comparar', exact: true }).click();

  await expect(page).toHaveURL(/\/comparar\/SCT_WyZN\/33426458$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('SCT_WyZN vs AlmeisZ');
  // The swap goes back to AlmeisZ first.
  await page.getByRole('link', { name: 'Ver a AlmeisZ frente a SCT_WyZN' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('AlmeisZ vs SCT_WyZN');
});

test('says which player is missing, and that a player is not compared with themselves', async ({
  page,
}) => {
  await page.goto('/comparar/AlmeisZ/no-existe-este-jugador');
  await expect(
    page.getByRole('heading', { name: 'No encontramos a no-existe-este-jugador' }),
  ).toBeVisible();
  await page.goto('/comparar/AlmeisZ/almeisz');
  await expect(page.getByRole('heading', { name: 'Es el mismo jugador' })).toBeVisible();
});

test('reads in English under /en', async ({ page }) => {
  await page.goto('/en/comparar/AlmeisZ/SCT_WyZN');
  await expect(
    page.getByText('Aim weighs 3 points more for AlmeisZ than for SCT_WyZN'),
  ).toBeVisible();
  await expect(page.getByText('AlmeisZ plays 32 BPM slower than SCT_WyZN')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: "Maps from SCT_WyZN that AlmeisZ hasn't played" }),
  ).toBeVisible();
});

test('previews the link with both cards facing each other', async ({ page, request }) => {
  await page.goto('/comparar/AlmeisZ/SCT_WyZN');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    'AlmeisZ vs SCT_WyZN',
  );
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  const response = await request.get(new URL(image ?? '').pathname);
  expect(response.status()).toBe(200);
  const body = await response.body();
  expect(body.subarray(1, 4).toString()).toBe('PNG');
  expect({ width: body.readUInt32BE(16), height: body.readUInt32BE(20) }).toEqual({
    width: 1200,
    height: 630,
  });
});
