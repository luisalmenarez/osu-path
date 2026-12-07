import 'server-only';

import { cookies } from 'next/headers';
import { cache } from 'react';

import { ME_COOKIE } from '@/config/routes';

import { decodeMe } from './rules';

/** The player this browser said it is ("Este soy yo"), or null. Once per request. */
export const getMe = cache(async () => decodeMe((await cookies()).get(ME_COOKIE)?.value));
