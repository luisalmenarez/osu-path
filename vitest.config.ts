import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

// Pure logic and Route Handlers (standard v2.1, section 13). Tests live next
// to the file they test: rules.ts → rules.test.ts.
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      // Server modules import server-only, which throws outside Next's server
      // bundle. The tests are server code: they get its empty build.
      'server-only': fileURLToPath(new URL('./node_modules/server-only/empty.js', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    // Placeholders so src/lib/env.ts validates; no test opens a connection.
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      BETTER_AUTH_SECRET: 'test-only-secret-at-least-32-characters-long',
      BETTER_AUTH_URL: 'http://localhost:3000',
      OSU_CLIENT_ID: '1',
      OSU_CLIENT_SECRET: 'test-only-osu-secret',
      // Pinned, so a value in the shell doesn't change which routes exist.
      WEBHOOK_EXAMPLE_SECRET: '',
    },
  },
});
