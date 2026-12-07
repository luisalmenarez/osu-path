'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { ROUTES } from '@/config/routes';
import { auth } from '@/lib/auth';

/** Ends the session on the server (its row is deleted), not only in the browser. */
export async function signOut(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect(ROUTES.login);
}
