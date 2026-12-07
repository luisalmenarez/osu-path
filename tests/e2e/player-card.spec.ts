import { expect, test } from '../fixtures/csp-guard';

// The player's card as an image: the PNG, its download and the link's preview. The osu! API
// answers from the AlmeisZ snapshot (OSU_API_MOCK in playwright.config.ts).

/** A PNG's width and height, from its IHDR chunk. */
function pngSize(body: Buffer) {
  expect(body.subarray(1, 4).toString()).toBe('PNG');
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
}

test('serves the card as a 1080 × 1350 PNG', async ({ request }) => {
  const response = await request.get('/u/AlmeisZ/carta.png');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe('image/png');
  expect(pngSize(await response.body())).toEqual({ width: 1080, height: 1350 });

  expect((await request.get('/u/no-existe-este-jugador/carta.png')).status()).toBe(404);
});

test('downloads the card from the player page', async ({ page }) => {
  await page.goto('/u/AlmeisZ');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Descargar mi carta' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('osu-path-AlmeisZ.png');
});

test('previews the link with the wide card, the name and the style', async ({ page, request }) => {
  await page.goto('/u/AlmeisZ');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    'AlmeisZ · Jugador de DT',
  );
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  const response = await request.get(new URL(image ?? '').pathname);
  expect(response.status()).toBe(200);
  expect(pngSize(await response.body())).toEqual({ width: 1200, height: 630 });
});
