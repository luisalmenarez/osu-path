import { expect, test } from '../fixtures/csp-guard';

// A player's progress (docs/decisions.md, osu!path 031 and 032). The osu! API answers from the
// AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts); the database has the seed migration's
// 89 days of AlmeisZ's global rank, and the profile visit keeps today's snapshot.

test('goes from the summary to the progress: figures, ranges, the seeded rank and the goal', async ({
  page,
}) => {
  await page.goto('/u/AlmeisZ');
  const week = page.getByRole('link', { name: /^Esta semana/ });
  await expect(week).toBeVisible();
  await week.click();
  await expect(page).toHaveURL(/\/u\/AlmeisZ\/progreso$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'El progreso de AlmeisZ' }),
  ).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Secciones de AlmeisZ' })
      .getByRole('link', { name: 'Progreso' }),
  ).toHaveAttribute('aria-current', 'page');
  for (const figure of ['Últimos 7 días', 'Últimos 30 días', 'Mejor día', 'Racha']) {
    await expect(page.getByRole('heading', { name: figure })).toBeVisible();
  }

  // The whole history, on the global rank: every seeded day plus today's.
  await page.getByRole('link', { name: 'Todo' }).click();
  await expect(page).toHaveURL(/\?rango=todo$/);
  await page.getByRole('link', { name: 'Global' }).click();
  await expect(page).toHaveURL(/\?rango=todo&puesto=global$/);
  const ranks = page.getByRole('table', { name: 'Puesto global, día a día' });
  expect(await ranks.getByRole('row').count()).toBeGreaterThanOrEqual(1 + 89 + 1);
  await expect(page.getByText(/solo hay puesto global/)).toBeVisible();

  // pp starts today: one day, and the realistic goal of "Cercanos y meta" as its line.
  await expect(page.getByText('Por ahora hay un solo día: la línea aparece mañana.')).toBeVisible();
  await expect(page.getByText(/^Meta realista · [\d.]+\s?pp$/)).toBeVisible();

  // The chart's readout by keyboard, like on hover.
  const slider = page.getByRole('slider', { name: /^Puesto global: recorre los días/ });
  await slider.focus();
  await page.keyboard.press('Home');
  await expect(slider).toHaveAttribute('aria-valuenow', '0');
  await expect(slider).toHaveAttribute('aria-valuetext', /^\d+ de \S+: #[\d.]+$/);
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '1');
});

test('shows the progress in English', async ({ page }) => {
  await page.goto('/en/u/AlmeisZ/progreso');
  await expect(page.getByRole('heading', { level: 1, name: "AlmeisZ's progress" })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Last 7 days' })).toBeVisible();
  await expect(page.getByRole('slider', { name: /^pp: go through the days/ })).toBeVisible();
});
