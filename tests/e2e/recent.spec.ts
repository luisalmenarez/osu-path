import { expect, test } from '../fixtures/csp-guard';

// The recent plays and "Para repetir" (docs/decisions.md, osu!path 030). The osu! API answers from
// the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts): 20 plays of a day, 6 passed, two of
// them past the last play of the recorded top; SCT_WyZN has none.

test('opens the recent plays from the tabs, with the session, "Para repetir" and every play', async ({
  page,
}) => {
  await page.goto('/u/AlmeisZ');
  await page
    .getByRole('navigation', { name: 'Secciones de AlmeisZ' })
    .getByRole('link', { name: 'Recientes' })
    .click();
  await expect(page).toHaveURL(/\/u\/AlmeisZ\/recientes$/);
  await expect(page.getByRole('heading', { level: 1, name: 'AlmeisZ · Recientes' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Recientes', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );

  // The session in numbers.
  const session = page.getByRole('region', { name: 'Tu sesión' });
  await expect(session.getByRole('definition')).toHaveText(['20', '6', /^105\spp$/, '2']);

  // Two maps worth replaying, each with why.
  const replay = page.getByRole('region', { name: 'Para repetir' }).getByRole('listitem');
  await expect(replay).toHaveCount(2);
  await expect(replay.first()).toContainText('Six Seven');
  await expect(replay.first()).toContainText(
    /0 misses y 94,37\s%: con 97,7\s% pasaría de \d+ a \d+\spp/,
  );
  await expect(replay.nth(1)).toContainText(
    /1 miss y 92,30\s%: con 97,7\s% pasaría de \d+ a \d+\spp/,
  );

  // Every play, failed ones with an F and how far they got.
  const rows = page.getByRole('list', { name: 'Tus plays recientes' }).getByRole('listitem');
  await expect(rows).toHaveCount(20);
  await expect(rows.first().getByRole('img', { name: 'Rango F' })).toBeVisible();
  await expect(rows.first()).toContainText(/Falló al 62\s%/);
  await expect(rows.first()).toContainText(/4 misses · 121x/);
  await expect(rows.first().getByRole('link')).toHaveAttribute('target', '_blank');
  await expect(rows.filter({ hasText: 'Entró a tu top' })).toHaveCount(2);
});

test('says so when the player has no plays in the last 24 hours, in English too', async ({
  page,
}) => {
  await page.goto('/u/SCT_WyZN/recientes');
  await expect(
    page.getByRole('heading', { name: 'Sin plays en las últimas 24 horas' }),
  ).toBeVisible();
  await page.goto('/en/u/SCT_WyZN/recientes');
  await expect(page.getByRole('heading', { name: 'No plays in the last 24 hours' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Recent', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('a player who does not exist has no recent page', async ({ page }) => {
  await page.goto('/u/nadie-existe-aqui/recientes');
  await expect(page.getByRole('heading', { name: 'No encontramos a ese jugador' })).toBeVisible();
});
