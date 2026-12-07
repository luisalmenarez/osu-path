import 'server-only';

import { env } from '@/lib/env';

/** Whether people can create their own account (AUTH_SIGNUP_ENABLED). */
export function isSignUpOpen(): boolean {
  return env.AUTH_SIGNUP_ENABLED;
}
