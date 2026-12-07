import { execFileSync } from 'node:child_process';

import { E2E_USER } from './e2e-user';

/**
 * Makes sure the E2E user exists with the suite's password, through the same
 * script a person uses (`bun run user:create`). Bun loads .env for it, so it
 * writes to the database in DATABASE_URL.
 */
export default function globalSetup(): void {
  execFileSync(
    'bun',
    [
      'scripts/create-user.ts',
      '--email',
      E2E_USER.email,
      '--name',
      E2E_USER.name,
      '--update-password',
    ],
    { stdio: 'inherit', env: { ...process.env, USER_PASSWORD: E2E_USER.password } },
  );
}
