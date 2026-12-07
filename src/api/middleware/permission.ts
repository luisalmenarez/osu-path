import { createMiddleware } from 'hono/factory';

import type { AuthedEnv } from '@/api/context';
import { can, type Permission } from '@/config/permissions';
import { forbidden } from '@/lib/api-errors';

/**
 * A 403 unless the user's role grants `permission` (src/config/permissions.ts).
 * Goes after requireSession. Whether the user may act on the very record is
 * the handler's check, once it has loaded it.
 */
export function requirePermission(permission: Permission) {
  return createMiddleware<AuthedEnv>(async (c, next) => {
    if (!can(c.var.user.role, permission)) throw forbidden();
    await next();
  });
}
