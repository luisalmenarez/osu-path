import { expect, test } from '../fixtures/csp-guard';

// Critical flow (c), docs/decisions.md osu!path 001: copy a list's download command. The osu! API
// answers from the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts).
test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('sees the download command of a list and copies it', async ({ page }) => {
  await page.goto('/u/AlmeisZ');
  const polish = page
    .locator('[data-slot=card]')
    .filter({ has: page.getByRole('heading', { name: 'Para pulir' }) });
  await expect(
    polish.getByRole('heading', { name: 'Siguiente paso: Sube tu speed' }),
  ).toBeVisible();

  const command = 'bun run maps:download --user AlmeisZ --list pulir';
  await expect(polish.locator('code')).toHaveText(command);
  await polish.getByRole('button', { name: 'Copiar comando' }).click();
  await expect(polish.getByRole('status')).toHaveText('Copiado');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(command);
});
