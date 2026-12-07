import { expect, test } from '../fixtures/csp-guard';

// Critical flow (c), docs/decisions.md osu!path 001: copy a list's download command. The osu! API
// answers from the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts).
test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('sees the download command of a list and copies it', async ({ page }) => {
  await page.goto('/u/AlmeisZ');
  const nextStep = page.getByRole('region', { name: 'Tu siguiente paso' });
  // The snapshot's aim share is even with its range (osu!path 012): longer maps.
  await expect(nextStep.getByRole('heading', { name: 'Aguanta mapas más largos' })).toBeVisible();
  await nextStep.getByRole('link', { name: 'Ver mapas para pulir' }).click();
  await expect(page).toHaveURL(/\?lista=pulir/);

  const panel = page.getByRole('tabpanel', { name: /^Para pulir/ });
  // The command is the second way now, folded under the list (osu!path 020).
  await panel.getByText('¿Usas la terminal?').click();
  const terminal = panel.getByRole('group');
  const command = 'bun run maps:download --user AlmeisZ --list pulir';
  await expect(terminal.locator('code')).toHaveText(command);
  await terminal.getByRole('button', { name: 'Copiar comando' }).click();
  await expect(terminal.getByRole('status')).toHaveText('Copiado');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(command);
});
