import type { Page } from '@playwright/test';

import { expect, test } from '../fixtures/csp-guard';

// The practice list (docs/decisions.md, osu!path 033), in Postgres by osu! ID. The osu! API answers
// from the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts): Six Seven and Pretty Little
// Psycho, worth replaying, were tried in the last 24 hours, so they are "Jugando".

const PRACTICE = '/u/AlmeisZ/practica';

/** Starts from an empty list: takes out whatever an earlier run left. */
async function emptyList(page: Page) {
  await page.goto(PRACTICE);
  const remove = page.getByRole('button', { name: /^Quitar .+ de la lista$/ });
  while ((await remove.count()) > 0) {
    const before = await remove.count();
    await remove.first().click();
    await expect(remove).toHaveCount(before - 1);
  }
  await expect(page.getByRole('heading', { name: 'Tu lista está vacía' })).toBeVisible();
}

test('without "mi perfil", "Practicar" offers to mark it first, then saves the map', async ({
  page,
}) => {
  await page.goto('/u/AlmeisZ/recientes');
  const replay = page.getByRole('region', { name: 'Para repetir' }).getByRole('listitem');
  const practice = replay.first().getByRole('button', { name: /^Practicar Six Seven/ });
  await practice.click();
  await expect(practice).toHaveAttribute('aria-expanded', 'true');
  await expect(
    page.getByText('Para guardar mapas en tu lista de práctica, primero di quién eres.'),
  ).toBeVisible();
  await replay.first().getByRole('button', { name: 'Este soy yo' }).click();
  // The page comes back with "mi perfil": now the button saves.
  await expect(practice).toHaveAttribute('aria-pressed', 'false');
  await emptyList(page);
});

test('saves maps from "Para repetir" and the lists, works out their status and changes it by hand', async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([{ name: 'osu-path-me', value: '33426458:AlmeisZ', url: baseURL! }]);
  await emptyList(page);

  // From "Para repetir".
  await page.goto('/u/AlmeisZ/recientes');
  const sixSeven = page.getByRole('button', { name: /^Practicar Six Seven/ });
  await sixSeven.click();
  await expect(page.getByRole('button', { name: /^En práctica Six Seven/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  // From a map card of the lists.
  await page.goto('/u/AlmeisZ');
  const style = page.getByRole('tabpanel', { name: /^Para tu estilo/ });
  const first = style.getByRole('button', { name: /^Practicar / }).first();
  await first.click();
  await expect(style.getByRole('button', { name: /^En práctica / })).toHaveCount(1);

  // The list: Six Seven is being played (it was tried today); the other one, to play.
  await page
    .getByRole('navigation', { name: 'Secciones de AlmeisZ' })
    .getByRole('link', { name: 'Práctica' })
    .click();
  await expect(page).toHaveURL(/\/u\/AlmeisZ\/practica$/);
  const list = page.getByRole('list', { name: 'Lista de práctica de AlmeisZ' });
  await expect(list.getByRole('listitem')).toHaveCount(2);
  const row = list.getByRole('listitem').filter({ hasText: 'Six Seven' });
  const status = row.getByRole('combobox', { name: /^Estado de Six Seven/ });
  await expect(status.locator('option:checked')).toHaveText('Automático: Jugando');
  await expect(page.getByText('1 jugando')).toBeVisible();
  await expect(page.getByText('1 por jugar')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Descargar todos \(\d\)$/ })).toBeVisible();

  // On a phone, the phone notice instead of the folder hint.
  const hint = page.getByText('Elige una carpeta, por ejemplo la de Songs de osu!.');
  const phone = page.getByText('En el celular se descargan, pero los .osz se importan en osu!');
  await expect(hint).toBeVisible();
  await expect(phone).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(phone).toBeVisible();
  await expect(hint).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 720 });

  // By hand, and it stays after a reload.
  const saved = page.waitForResponse((response) => response.request().method() === 'POST');
  await status.selectOption('MASTERED');
  await expect(page.getByText('1 dominado')).toBeVisible();
  await saved;
  await page.reload();
  await expect(
    list.getByRole('combobox', { name: /^Estado de Six Seven/ }).locator('option:checked'),
  ).toHaveText('Dominado');

  // Out of the list.
  await list.getByRole('button', { name: /^Quitar Six Seven/ }).click();
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await emptyList(page);
});

test('another player sees the list without changing it', async ({ page }) => {
  await page.goto(PRACTICE);
  await expect(page.getByRole('heading', { name: 'AlmeisZ · Práctica' })).toBeVisible();
  await expect(page.getByRole('combobox')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Quitar / })).toHaveCount(0);
  await page.goto('/en/u/AlmeisZ/practica');
  await expect(page.getByRole('heading', { name: 'AlmeisZ · Practice' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Practice', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
});
