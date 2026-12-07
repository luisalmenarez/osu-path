import { expect, test } from '../fixtures/csp-guard';

// The nearby players and the goal (docs/decisions.md, osu!path 018). The osu! API answers from the
// AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts): #971 in Colombia, with the ranking
// pages of the nearby players (20) and of the default goal, top 500 (10).

test('opens the nearby page from the profile, changes the goal and simulates a play', async ({
  page,
}) => {
  await page.goto('/u/AlmeisZ');
  await page.getByRole('link', { name: 'Jugadores cercanos y meta' }).click();
  await expect(page).toHaveURL(/\/u\/AlmeisZ\/cercanos$/);
  await expect(page.getByRole('heading', { level: 1, name: 'AlmeisZ' })).toBeVisible();

  // The default goal is the next round rank above, with what is missing and the plays that do it.
  const goal = page.getByRole('region', { name: 'Top 500' });
  await expect(goal.getByTestId('pp-missing')).toHaveText(/^[\d.]+\s?pp$/);
  await expect(goal.getByText('Con una play')).toBeVisible();
  await expect(goal.getByText('Con tres plays')).toBeVisible();

  // Every nearby player links to their profile; the player closes the list.
  const list = page.getByRole('list', { name: 'Jugadores cerca de ti' });
  await expect(list.getByRole('listitem')).toHaveCount(15);
  await expect(list.getByRole('listitem').last()).toContainText('AlmeisZ');
  await expect(list.getByRole('link').first()).toHaveAttribute('href', /^\/u\/[^/]+$/);
  await expect(list.getByRole('img', { name: /^Radar de .+: precisión/ }).first()).toBeVisible();

  // Another goal, on the nearby ranking page: no new page to read.
  await page.getByLabel('Otro puesto del país').fill('960');
  await page.getByRole('button', { name: 'Ver' }).click();
  await expect(page).toHaveURL(/\?meta=960$/);
  const closer = page.getByRole('region', { name: 'Top 960' });
  await expect(closer.getByTestId('pp-missing')).toBeVisible();

  // The simulator weighs the play into the top and estimates the rank.
  const simulator = page.getByRole('region', { name: 'Simulador' });
  await simulator.getByLabel('Si haces una play de').fill('1');
  await expect(simulator.getByRole('status')).toContainText('no entra en tu top 100');
  await simulator.getByRole('button', { name: /^La de la meta/ }).click();
  await expect(simulator.getByRole('status')).toContainText('Tu pp total sube');
  await expect(simulator.getByRole('status')).toContainText(/#9[56]\d/);
});

test('reads the goal from the URL, and ignores one below the player', async ({ page }) => {
  await page.goto('/en/u/AlmeisZ/cercanos?meta=5000');
  await expect(page.getByText('Your goal', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Top 500' })).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Players near you' }).getByRole('listitem'),
  ).toHaveCount(15);
});
