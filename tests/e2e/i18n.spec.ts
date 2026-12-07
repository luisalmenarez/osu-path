import type { Page } from '@playwright/test';

import { expect, test } from '../fixtures/csp-guard';

// Spanish by default and without prefix, English under /en (docs/decisions.md, osu!path 014).
// The osu! API answers from the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts).

test.describe('in English', () => {
  test.use({ locale: 'en-US' });

  test("lands on English the first time, from the browser's language", async ({ page }) => {
    // Only on the home page: a link to a player opens in the language of the link.
    await page.goto('/u/AlmeisZ');
    await expect(page).toHaveURL(/\/u\/AlmeisZ$/);
    await page.goto('/');
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('gain you pp');
  });

  test('types a username and sees the player profile', async ({ page }) => {
    await page.goto('/en');
    await page.getByLabel('Enter your osu! username').fill('almeisz');
    await page.getByRole('button', { name: 'Show my path' }).click();

    await expect(page).toHaveURL(/\/en\/u\/almeisz$/);
    await expect(page.getByRole('heading', { level: 1, name: 'AlmeisZ' })).toBeVisible();
    const profile = page.getByRole('region', { name: 'Your profile' });
    await expect(profile.getByText('DT player', { exact: true })).toBeVisible();
    await expect(profile.getByText('3,137 pp').first()).toBeVisible();
    await expect(page.getByRole('img', { name: /^Radar: aim \d+%, speed \d+%/ })).toBeVisible();
    await expect(
      page.getByRole('list', { name: 'Your top plays' }).getByRole('listitem'),
    ).toHaveCount(10);
    await expect(page.getByRole('tab', { name: /^Steal pp/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Download my card' })).toHaveAttribute(
      'href',
      '/u/AlmeisZ/carta.png?lang=en',
    );
  });
});

// The style chip, inside the profile: while the page streams in, a hidden copy can sit outside it.
const profileEs = (page: Page) => page.getByRole('region', { name: 'Tu perfil' });
const profileEn = (page: Page) => page.getByRole('region', { name: 'Your profile' });

test('switches the language on the same page and remembers it', async ({ page }) => {
  await page.goto('/u/AlmeisZ?lista=robar');
  await expect(profileEs(page).getByText('Jugador de DT', { exact: true })).toBeVisible();
  const language = page.getByRole('navigation', { name: 'Idioma' });

  await language.getByRole('link', { name: 'EN' }).click();
  await expect(page).toHaveURL(/\/en\/u\/AlmeisZ\?lista=robar$/);
  await expect(profileEn(page).getByText('DT player', { exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: /^Steal pp/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  // The choice stays for the home page; a link to a player keeps the language of the link.
  await page.goto('/');
  await expect(page).toHaveURL(/\/en$/);
  await page.goto('/u/AlmeisZ');
  await expect(page).toHaveURL(/\/u\/AlmeisZ$/);
  await expect(profileEs(page).getByText('Jugador de DT', { exact: true })).toBeVisible();

  await page.goto('/en');
  await page
    .getByRole('navigation', { name: 'Language' })
    .getByRole('link', { name: 'ES' })
    .click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await page.goto('/');
  await expect(page).toHaveURL(/:\d+\/$/);
});

test('serves the card in the language it is asked for', async ({ request }) => {
  const spanish = await request.get('/u/AlmeisZ/carta.png');
  const english = await request.get('/u/AlmeisZ/carta.png?lang=en');
  expect([spanish.status(), english.status()]).toEqual([200, 200]);
  expect((await spanish.body()).equals(await english.body())).toBe(false);
});
