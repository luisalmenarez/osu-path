/*
 * Manages the API keys of the systems that call the API (n8n, integrations).
 * The plugin's HTTP endpoints are off (src/config/api-keys.ts), so keys are
 * managed from here:
 *
 *   bun run apikey:create --email n8n@example.com --name n8n [--days 90]
 *   bun run apikey:list [--email n8n@example.com]
 *   bun run apikey:revoke --id <key id>
 *
 * A key belongs to a user and acts with that user's permissions: give each
 * system its own user (bun run user:create). The key is shown once, when it
 * is created; only its hash is stored. Bun loads .env, so it talks to the
 * same database as the app.
 */
import { parseArgs } from 'node:util';

import { apiKey } from '@better-auth/api-key';
import { PrismaPg } from '@prisma/adapter-pg';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';

import { API_KEY_DEFAULT_DAYS, API_KEY_HEADER, API_KEY_OPTIONS } from '../src/config/api-keys';
import { PrismaClient } from '../src/generated/prisma/client';

const USAGE = `Usage:
  bun run apikey:create --email <owner> --name <name> [--days ${API_KEY_DEFAULT_DAYS}]
  bun run apikey:list [--email <owner>]
  bun run apikey:revoke --id <key id>`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    email: { type: 'string' },
    name: { type: 'string' },
    days: { type: 'string', default: String(API_KEY_DEFAULT_DAYS) },
    id: { type: 'string' },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const connectionString = process.env['DATABASE_URL'];
if (!connectionString) fail('DATABASE_URL is not set (see .env.example).');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function ownerId(email: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true },
  });
  return user?.id ?? fail(`No user with ${email} (create it with bun run user:create).`);
}

async function create() {
  const { email, name } = values;
  if (!email || !name?.trim()) fail(USAGE);
  const maxName = 32; // The plugin's maximumNameLength.
  if (name.trim().length > maxName) fail(`--name can have up to ${maxName} characters.`);
  const days = Number(values.days);
  if (!Number.isInteger(days) || days < 1 || days > API_KEY_OPTIONS.keyExpiration.maxExpiresIn) {
    fail(`--days must be a whole number from 1 to ${API_KEY_OPTIONS.keyExpiration.maxExpiresIn}.`);
  }
  // The app's own plugin options, so the key is hashed and stored as the API expects.
  const auth = betterAuth({
    secret: process.env['BETTER_AUTH_SECRET'],
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    plugins: [apiKey(API_KEY_OPTIONS)],
  });
  const created = await auth.api.createApiKey({
    body: { userId: await ownerId(email), name: name.trim(), expiresIn: days * 24 * 60 * 60 },
  });
  console.log(`Created "${created.name}" (id ${created.id}), valid until ${created.expiresAt?.toISOString()}.
Send it in the ${API_KEY_HEADER} header. It is shown only this once:

${created.key}
`);
}

async function list() {
  const keys = await prisma.apiKey.findMany({
    where: values.email ? { referenceId: await ownerId(values.email) } : {},
    select: {
      id: true,
      name: true,
      start: true,
      enabled: true,
      expiresAt: true,
      lastRequest: true,
      user: { select: { email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  if (keys.length === 0) return console.log('No API keys.');
  console.table(
    keys.map((key) => ({
      id: key.id,
      name: key.name,
      starts: `${key.start ?? ''}…`,
      owner: key.user.email,
      enabled: key.enabled,
      expires: key.expiresAt?.toISOString() ?? 'never',
      'last used': key.lastRequest?.toISOString() ?? 'never',
    })),
  );
}

async function revoke() {
  if (!values.id) fail(USAGE);
  const { count } = await prisma.apiKey.deleteMany({ where: { id: values.id } });
  if (count === 0) fail(`No API key with id ${values.id}.`);
  console.log(`Revoked ${values.id}: it stops working on its next request.`);
}

const COMMANDS: Record<string, () => Promise<void>> = { create, list, revoke };
const command = COMMANDS[positionals[0] ?? ''] ?? fail(USAGE);

try {
  await command();
} finally {
  await prisma.$disconnect();
}
