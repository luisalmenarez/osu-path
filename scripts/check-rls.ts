/*
 * Fails when a table in `public` has Row Level Security off. CI runs it after
 * applying every migration: a table without RLS would be open through
 * Supabase's Data API (see the init migration). Same command locally:
 * `bun run db:check-rls`.
 */
import pg from 'pg';

const connectionString = process.env['DATABASE_URL'];
if (!connectionString) {
  console.error('DATABASE_URL is not set (see .env.example).');
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  const { rows } = await client.query<{ table: string }>(`
    SELECT c.relname AS table
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity
    ORDER BY 1
  `);
  if (rows.length > 0) {
    console.error(`Tables without RLS: ${rows.map((row) => row.table).join(', ')}.`);
    console.error('Enable it in their migration: ALTER TABLE "<table>" ENABLE ROW LEVEL SECURITY;');
    process.exit(1);
  }
  console.log('RLS is on for every table in public.');
} finally {
  await client.end();
}
