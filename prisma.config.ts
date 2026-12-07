import 'dotenv/config';

import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Migrations use the direct connection: Supabase's pooler (pgbouncer in
    // transaction mode) can't run them. Locally both are the same database.
    url: process.env['DIRECT_URL'] || process.env['DATABASE_URL'],
  },
});
