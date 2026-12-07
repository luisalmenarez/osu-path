import { expect, test } from '../fixtures/csp-guard';

// The top plays as rows, like osu!'s "Best Performance": 10 on view, the top 50 behind "Ver más".
// The osu! API answers from the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts).
test('shows the first 10 top plays and opens the rest of the top 50', async ({ page }) => {
  await page.goto('/u/AlmeisZ');
  const plays = page.getByRole('list', { name: 'Tus mejores plays' });
  const rows = plays.getByRole('listitem');
  await expect(rows).toHaveCount(10);

  const first = rows.first();
  await expect(first.getByRole('img', { name: /^Rango S/ })).toBeVisible();
  await expect(first).toContainText(/#1/);
  await expect(first.getByRole('link')).toHaveAttribute('href', /osu\.ppy\.sh\/beatmapsets\/\d+/);
  // The pp it adds to the total, with its weight: "185 pp · 100 %".
  await expect(first).toContainText(/\d+\spp · 100\s%/);

  const more = page.getByRole('button', { name: /^Ver más/ });
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  await more.click();
  await expect(rows).toHaveCount(50);
  await expect(page.getByRole('button', { name: 'Ver menos' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  // Past the 10 plays with measured attributes, the stars are marked as estimated.
  await expect(rows.nth(10)).toContainText(/~\d+,\d★/);
  await expect(rows.nth(10).getByText('(estimadas)')).toBeAttached();

  await page.getByRole('button', { name: 'Ver menos' }).click();
  await expect(rows).toHaveCount(10);
});
