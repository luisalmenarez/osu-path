import { expect, test } from '../fixtures/csp-guard';

// Critical flow (b), docs/decisions.md osu!path 001: see the lists with difficulty, mods and
// reference pp. The osu! API answers from the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts).
test('sees "Para tu estilo" and "Robar pp" with difficulty, mods and reference pp', async ({
  page,
}) => {
  await page.goto('/u/AlmeisZ');
  await expect(page.getByRole('heading', { level: 1, name: 'AlmeisZ' })).toBeVisible();

  for (const name of ['Para tu estilo', 'Robar pp']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
    const first = page.getByRole('list', { name }).getByRole('listitem').first();
    // Artist - title [difficulty], then +mods · stars★ · BPM · length · ~pp.
    await expect(first.getByRole('link')).toHaveText(/ - .+ \[.+\]$/);
    await expect(first).toContainText(/\+[A-Z]+ · \d+,\d{2}★ · \d+ BPM · \d+:\d{2} · ~\d+ pp/);
  }
  await expect(page.getByRole('list', { name: 'Robar pp' }).getByRole('listitem')).toHaveCount(20);
});
