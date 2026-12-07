import type { Page } from '@playwright/test';

import { expect, test } from '../fixtures/csp-guard';

// Downloading maps from the browser (docs/decisions.md, osu!path 020) against a simulated mirror:
// the tests never download from the real ones. The osu! API answers from the AlmeisZ snapshot.
const ZIP = Buffer.from('PK\u0003\u0004 a simulated .osz');
const CORS = { 'access-control-allow-origin': '*', 'content-type': 'application/octet-stream' };

async function mirror(page: Page, body: Buffer | string = ZIP) {
  for (const url of ['https://osu.direct/api/d/*', 'https://api.nerinyan.moe/d/*']) {
    await page.route(url, (route) => route.fulfill({ status: 200, headers: CORS, body }));
  }
}

const styleList = (page: Page) => page.getByRole('list', { name: 'Para tu estilo' });

test('downloads one map from its card, without leaving the page, and remembers it', async ({
  page,
}) => {
  await mirror(page);
  await page.goto('/u/AlmeisZ');
  const card = styleList(page).getByRole('listitem').first();

  const download = page.waitForEvent('download');
  await card.getByRole('button', { name: /^Descargar / }).click();
  expect((await download).suggestedFilename()).toMatch(/^\d+ .+\.osz$/);
  await expect(card.getByRole('button', { name: /^Descargado / })).toBeVisible();
  // The button doesn't follow the card's link.
  expect(page.context().pages()).toHaveLength(1);
  await expect(page).toHaveURL(/\/u\/AlmeisZ/);

  await page.reload();
  await expect(
    styleList(page)
      .getByRole('listitem')
      .first()
      .getByRole('button', { name: /^Descargado / }),
  ).toBeVisible();
});

test('offers a direct link to the mirror when none gives a zip', async ({ page }) => {
  await mirror(page, '<html>rate limited</html>');
  await page.goto('/u/AlmeisZ');
  const card = styleList(page).getByRole('listitem').first();
  await card.getByRole('button', { name: /^Descargar / }).click();
  await expect(card.getByRole('link', { name: /^Enlace directo / })).toHaveAttribute(
    'href',
    /^https:\/\/osu\.direct\/api\/d\/\d+$/,
  );
});
