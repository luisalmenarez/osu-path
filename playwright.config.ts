import { defineConfig, devices } from '@playwright/test';

/*
 * The critical flows, end to end (standard v2.1, section 13). The template's
 * one flow is the login: sign in and land on the dashboard. CI serves the
 * production build (`bun run start`); locally the dev server, reused if it is
 * already running. Both talk to the database in DATABASE_URL.
 */
const PORT = 3000;
const BASE_URL = process.env['PLAYWRIGHT_BASE_URL'] ?? `http://localhost:${PORT}`;
const CI = Boolean(process.env['CI']);

export default defineConfig({
  testDir: './tests/e2e',
  // Creates (or resets) the E2E user before the suite (tests/fixtures/global-setup.ts).
  globalSetup: './tests/fixtures/global-setup.ts',
  timeout: CI ? 60_000 : 30_000,
  expect: { timeout: CI ? 15_000 : 5_000 },
  fullyParallel: false,
  workers: 1,
  retries: CI ? 1 : 0,
  reporter: CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  // A Spanish browser, so the specs land on the default language; i18n.spec.ts asks for English.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], locale: 'es-CO' } }],
  webServer: {
    command: CI ? 'bun run start' : 'bun run dev',
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: !CI,
    timeout: 120_000,
    // The osu! API from fixtures: no network calls (.env.example, OSU_API_MOCK).
    env: { OSU_API_MOCK: 'true' },
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
