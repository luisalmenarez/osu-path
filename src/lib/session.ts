import 'server-only';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { ROUTES } from '@/config/routes';
import { auth, type Session } from '@/lib/auth';

/**
 * This request's session, or null. Read once per request however many layouts
 * and loaders ask for it.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  return auth.api.getSession({ headers: await headers() });
});

/**
 * The session, or a redirect to the login. The proxy only filters on the
 * cookie's presence; this is the check that counts, and every loader, Server
 * Action and API endpoint makes it again.
 */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect(ROUTES.login);
  return session;
}
