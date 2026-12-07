/**
 * Prisma's error codes, read without importing its runtime: these are checked
 * where a write races another and the answer has to be the one the loser
 * deserves, not a 500.
 */

function hasCode(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}

/** P2002: a unique index refused the write, so something equal already exists. */
export function isUniqueViolation(error: unknown): boolean {
  return hasCode(error, 'P2002');
}

/** P2003: a foreign key refused the write, so something still points at the row. */
export function isForeignKeyViolation(error: unknown): boolean {
  return hasCode(error, 'P2003');
}
