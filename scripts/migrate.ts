/*
 * Applies pending migrations (prisma migrate deploy) to the database of
 * DIRECT_URL, or DATABASE_URL when there is none, as prisma.config.ts does.
 * It refuses a pooler URL: Supabase's pooler runs pgbouncer in transaction
 * mode, which breaks migrations halfway.
 *
 * Wherever the app is hosted, this runs once per release, before the new
 * version takes traffic: as a release job or step (Azure Container Apps,
 * Fly, a CI deploy job) with `bun run db:deploy`, or inside the build with
 * MIGRATE_ON_BUILD=true (scripts/build.sh). Never on preview deploys that
 * share a database: they would apply an unmerged PR's migration. Bun loads
 * .env, so locally it migrates the same database as the app.
 */
import { spawnSync } from 'node:child_process';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const url =
  process.env['DIRECT_URL'] ||
  process.env['POSTGRES_URL_NON_POOLING'] ||
  process.env['DATABASE_URL'];
if (!url) fail('Set DIRECT_URL (or DATABASE_URL) to migrate.');
if (/:6543\//.test(url) || url.includes('pgbouncer=true')) {
  fail(
    'The migration URL points to the pooler; migrations need the direct connection (DIRECT_URL, port 5432).',
  );
}

const migrate = spawnSync('prisma', ['migrate', 'deploy'], { stdio: 'inherit' });
process.exit(migrate.status ?? 1);
