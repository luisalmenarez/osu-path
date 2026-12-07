import 'server-only';

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@/generated/prisma/client';
import { connectionOptions } from '@/lib/database-url';
import { env } from '@/lib/env';

/*
 * One connection pool per process (standard v2.1, section 8), opened the first
 * time it is used: the database is optional (docs/decisions.md, osu!path 015),
 * so importing this never needs DATABASE_URL. In development Next reloads
 * modules on every change, so the client is kept on globalThis instead of
 * opening a new pool each time.
 */

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

function createClient(): PrismaClient {
  if (!env.DATABASE_URL)
    throw new Error('DATABASE_URL is not set: nothing should open the database');
  const adapter = new PrismaPg(connectionOptions(env.DATABASE_URL));
  return new PrismaClient({ adapter });
}

/** The client, created on first use. */
export function getPrisma(): PrismaClient {
  const prisma = globalForPrisma.prisma ?? createClient();
  globalForPrisma.prisma = prisma;
  return prisma;
}
