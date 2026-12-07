import { expect, test } from '../fixtures/csp-guard';

// Critical flow (b), docs/decisions.md osu!path 001: see the lists with difficulty, mods and
// reference pp. The osu! API answers from the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts).
test('sees "Para tu estilo" and "Robar pp" with difficulty, mods and reference pp', async ({
  page,
}) => {
  await page.goto('/u/AlmeisZ');
  await expect(page.getByRole('heading', { level: 1, name: 'AlmeisZ' })).toBeVisible();

  for (const [name, param] of [
    ['Para tu estilo', 'estilo'],
    ['Robar pp', 'robar'],
  ] as const) {
    await page.getByRole('tab', { name: new RegExp(`^${name}`) }).click();
    await expect(page).toHaveURL(new RegExp(`\\?lista=${param}`));
    const first = page.getByRole('list', { name }).getByRole('listitem').first();
    // The cover's chips (mods), the difficulty, stars with mods and the reference pp.
    await expect(first.getByText(/^(NM|[A-Z]{2}( [A-Z]{2})*)$/)).toBeVisible();
    await expect(first).toContainText(/\d+,\d{2}★ con mods/);
    await expect(first.getByRole('link')).toContainText(/\d+\spp$/);
    // The card opens the map's page on osu!path (osu!path 022).
    await expect(first.getByRole('link')).toHaveAttribute('href', /^\/mapas\/\d+\?b=\d+&m=\w+$/);
  }
  // Up to 20, as many as the measured candidates allow (docs/decisions.md, osu!path 011).
  const steal = await page.getByRole('list', { name: 'Robar pp' }).getByRole('listitem').count();
  expect(steal).toBeGreaterThan(0);
  expect(steal).toBeLessThanOrEqual(20);
});
