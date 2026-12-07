import { expect, test } from '../fixtures/csp-guard';

// Critical flow (a), docs/decisions.md osu!path 001: type a username and see the profile. The
// osu! API answers from the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts).
test('types a username and sees the player profile', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Escribe tu usuario de osu!').fill('almeisz');
  await page.getByRole('button', { name: 'Ver perfil' }).click();

  await expect(page).toHaveURL(/\/u\/almeisz$/);
  await expect(page.getByRole('heading', { level: 1, name: 'AlmeisZ' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Estilo: Jugador de DT' })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Aim \d+ ?%, speed \d+ ?%$/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sus 5 mejores plays' })).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Sus 5 mejores plays' }).getByRole('listitem'),
  ).toHaveCount(5);
});
