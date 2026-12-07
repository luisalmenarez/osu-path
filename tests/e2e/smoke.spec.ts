import { expect, test } from '../fixtures/csp-guard';
import { E2E_USER } from '../fixtures/e2e-user';

test('signs in and lands on the dashboard', async ({ page }) => {
  // A private page without a session goes to the login, remembering where it was going.
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);

  await page.getByLabel('Correo').fill(E2E_USER.email);
  await page.getByLabel('Contraseña').fill(E2E_USER.password);
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole('heading', { level: 1, name: `Hola, ${E2E_USER.name}` }),
  ).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
});
