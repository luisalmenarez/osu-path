/*
 * Creates a user from the terminal: sign-up is closed by default
 * (AUTH_SIGNUP_ENABLED), so this is how the first accounts are made.
 *
 *   bun run user:create --email ana@example.com --name "Ana"
 *
 * The password is asked without echoing it, or read from USER_PASSWORD for a
 * script (the E2E setup). With --update-password, an existing user gets the
 * new password instead of an error. Bun loads .env, so it talks to the same
 * database as the app.
 */
import { parseArgs } from 'node:util';

import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from 'better-auth/crypto';

import { PASSWORD_MIN_LENGTH } from '../src/features/auth/rules';
import { PrismaClient } from '../src/generated/prisma/client';

const { values } = parseArgs({
  options: {
    email: { type: 'string' },
    name: { type: 'string' },
    'update-password': { type: 'boolean', default: false },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

/** Reads a line from the terminal without showing what is typed. */
async function askHidden(question: string): Promise<string> {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) fail('No terminal to ask the password: set USER_PASSWORD.');
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding('utf8');
  let answer = '';
  return new Promise((resolve) => {
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          stdout.write('\n');
          resolve(answer);
          return;
        }
        if (char === '\u0003') process.exit(130);
        answer = char === '\u007f' ? answer.slice(0, -1) : answer + char;
      }
    };
    stdin.on('data', onData);
  });
}

const email = values.email?.trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  fail('Usage: bun run user:create --email <email> [--name <name>] [--update-password]');
}
const name = values.name?.trim() || email.split('@')[0] || email;

const password = process.env['USER_PASSWORD'] ?? (await askHidden('Password: '));
if (password.length < PASSWORD_MIN_LENGTH) {
  fail(`The password needs at least ${PASSWORD_MIN_LENGTH} characters.`);
}

const connectionString = process.env['DATABASE_URL'];
if (!connectionString) fail('DATABASE_URL is not set (see .env.example).');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

try {
  const hash = await hashPassword(password);
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    if (!values['update-password']) fail(`${email} already exists (--update-password changes it).`);
    const updated = await prisma.account.updateMany({
      where: { userId: existing.id, providerId: 'credential' },
      data: { password: hash },
    });
    // A user who only signed in some other way gets a credential account now.
    if (updated.count === 0) {
      await prisma.account.create({
        data: {
          id: crypto.randomUUID(),
          accountId: existing.id,
          providerId: 'credential',
          userId: existing.id,
          password: hash,
        },
      });
    }
    console.log(`Password updated for ${email}.`);
  } else {
    const id = crypto.randomUUID();
    // The same rows Better Auth writes on sign-up: the user and its
    // credential account, which holds the hash.
    await prisma.user.create({
      data: {
        id,
        email,
        name,
        accounts: {
          create: {
            id: crypto.randomUUID(),
            accountId: id,
            providerId: 'credential',
            password: hash,
          },
        },
      },
    });
    console.log(`Created ${email}.`);
  }
} finally {
  await prisma.$disconnect();
}
