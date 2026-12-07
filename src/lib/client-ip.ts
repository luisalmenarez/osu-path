import 'server-only';

import { getIP } from 'better-auth/api';

import { env } from '@/lib/env';

/**
 * Where the client's IP is read from, for Better Auth's login limit
 * (src/lib/auth.ts) and the API's (src/api/middleware/rate-limit.ts), so the
 * two always read it the same way: only the header the hosting platform
 * writes (TRUSTED_IP_HEADER), never one a client could forge. A project that
 * needs trustedProxies or ipv6Subnet adds them here.
 */
export function ipAddressOptions() {
  return { ipAddressHeaders: env.TRUSTED_IP_HEADER ? [env.TRUSTED_IP_HEADER] : [] };
}

/** The client's IP, or null without TRUSTED_IP_HEADER or a usable value in it. */
export function clientIp(request: Request): string | null {
  if (!env.TRUSTED_IP_HEADER) return null;
  return getIP(request, { advanced: { ipAddress: ipAddressOptions() } });
}
