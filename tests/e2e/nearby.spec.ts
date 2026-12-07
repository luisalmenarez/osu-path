import { expect, test } from '../fixtures/csp-guard';

// The nearby players and the goal (docs/decisions.md, osu!path 019 and 022). The osu! API answers
// from the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts): #971 in Colombia, best play
// 185 pp, with the ranking pages of the nearby players (20), of the realistic goal's search (18)
// and of the next round rank, top 500 (10).

test('opens the nearby page on the realistic goal, switches to top 500 and simulates a play', async ({
  page,
}) => {
  await page.goto('/u/AlmeisZ');
  await page
    .getByRole('navigation', { name: 'Secciones de AlmeisZ' })
    .getByRole('link', { name: 'Cercanos y meta' })
    .click();
  await expect(page).toHaveURL(/\/u\/AlmeisZ\/cercanos$/);
  await expect(page.getByRole('heading', { level: 1, name: 'AlmeisZ' })).toBeVisible();

  // By default, the realistic goal: a rank that 3 plays like the best reach.
  await expect(page.getByRole('link', { name: 'Meta realista' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  const realistic = page.getByRole('region', { name: /^Puesto #\d+$/ });
  await expect(realistic.getByText('Hasta donde llegas con 3 plays como tu mejor')).toBeVisible();
  await expect(realistic.getByTestId('pp-missing')).toHaveText(/^[\d.]+\s?pp$/);
  await expect(realistic.getByText('Con una play')).toBeVisible();
  await expect(realistic.getByText('Con tres plays')).toBeVisible();

  // Every nearby player links to their profile; the player closes the list.
  const list = page.getByRole('list', { name: 'Jugadores cerca de ti' });
  await expect(list.getByRole('listitem')).toHaveCount(15);
  await expect(list.getByRole('listitem').last()).toContainText('AlmeisZ');
  await expect(list.getByRole('link').first()).toHaveAttribute('href', /^\/u\/[^/]+$/);
  await expect(list.getByRole('img', { name: /^Radar de .+: precisión/ }).first()).toBeVisible();

  // Top 500 needs a play worth more than twice the best: it counts plays like the best instead.
  await page.getByRole('link', { name: 'Top 500' }).click();
  await expect(page).toHaveURL(/\?meta=500$/);
  const top500 = page.getByRole('region', { name: 'Top 500' });
  await expect(top500.getByText(/^Con plays como tu mejor \(185\s?pp\)$/)).toBeVisible();
  await expect(top500.getByText('Con una play')).toHaveCount(0);
  await expect(top500.getByText('Con tres plays')).toHaveCount(0);

  // Another rank, on the nearby ranking page.
  await page.getByLabel('Otro puesto del país').fill('960');
  await page.getByRole('button', { name: 'Ver' }).click();
  await expect(page).toHaveURL(/\?meta=960$/);
  await expect(
    page.getByRole('region', { name: 'Puesto #960' }).getByTestId('pp-missing'),
  ).toBeVisible();

  // The simulator weighs the play into the top and estimates the rank.
  const simulator = page.getByRole('region', { name: 'Simulador' });
  await simulator.getByLabel('Si haces una play de').fill('1');
  await expect(simulator.getByRole('status')).toContainText('no entra en tu top 100');
  await simulator.getByRole('button', { name: /^La de la meta/ }).click();
  await expect(simulator.getByRole('status')).toContainText('Tu pp total sube');
  await expect(simulator.getByRole('status')).toContainText(/#9[56]\d/);
});

test('in English: the realistic goal by default, and top 500 counted in plays like the best', async ({
  page,
}) => {
  // A goal below the player is ignored: the realistic one instead.
  await page.goto('/en/u/AlmeisZ/cercanos?meta=5000');
  await expect(page.getByRole('link', { name: 'Realistic goal' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect(page.getByRole('region', { name: /^Rank #\d+$/ })).toContainText(
    'As far as 3 plays like your best',
  );
  await expect(
    page.getByRole('list', { name: 'Players near you' }).getByRole('listitem'),
  ).toHaveCount(15);

  await page.getByRole('link', { name: 'Top 500' }).click();
  const top500 = page.getByRole('region', { name: 'Top 500' });
  await expect(top500.getByText(/^With plays like your best \(185\s?pp\)$/)).toBeVisible();
  await expect(top500.getByText('not enough')).toBeVisible();
});
