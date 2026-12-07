import { expect, test } from '../fixtures/csp-guard';

// The site is up: the API answers its liveness check and the home page shows the search.
test('the site and its API are up', async ({ page, request }) => {
  const health = await request.get('/api/health');
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok' });

  await page.goto('/');
  await expect(page.getByRole('search')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('subir tu pp');
});
