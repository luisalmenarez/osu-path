import { createAuthClient } from 'better-auth/react';

/** Better Auth from the browser: same origin, so it needs no URL. */
export const authClient = createAuthClient();
