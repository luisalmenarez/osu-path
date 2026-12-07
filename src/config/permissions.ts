/*
 * Who can do what, declared once (standard v2.1, section 9): a typed map from
 * role to the actions it may take, as resource:action. Every Server Action,
 * API endpoint and loader checks can() before its logic, and also that the
 * user may act on that very record (ownership). The interface reads the same
 * map only to hide or disable.
 *
 * The template starts with a single role and no actions. A project adds its
 * roles (and a `role` column on User) and its actions here, with one test per
 * role and critical action.
 */

export const ROLES = ['user'] as const;
export type Role = (typeof ROLES)[number];

export type Permission = `${string}:${string}`;

export const permissions = {
  user: [],
} as const satisfies Record<Role, readonly Permission[]>;

/** Whether `role` may perform `permission`. Ownership of the record is checked apart. */
export function can(role: Role, permission: Permission): boolean {
  const granted: readonly Permission[] = permissions[role];
  return granted.includes(permission);
}
