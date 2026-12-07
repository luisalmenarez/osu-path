import type { z } from 'zod';

import { SPANISH } from '@/lib/api-errors';

/*
 * A form's input is checked with Zod before a Server Action uses it
 * (standard v2.1, section 8), and the field errors go back to the form. The
 * API validates with createRoute() instead (src/api/router.ts).
 */

export type FieldErrors = Partial<Record<string, string[]>>;

/** A Server Action's input: the data, or each field's messages for the form. */
export type ParsedInput<T> = { data: T; fieldErrors?: undefined } | { fieldErrors: FieldErrors };

/** A form's text fields checked against `schema`. Files are left out: they are checked apart. */
export function parseFormData<S extends z.ZodType>(
  formData: FormData,
  schema: S,
): ParsedInput<z.output<S>> {
  const fields: Record<string, string> = {};
  for (const [key, value] of formData.entries()) if (typeof value === 'string') fields[key] = value;
  const result = schema.safeParse(fields, SPANISH);
  if (result.success) return { data: result.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join('.') || '_form';
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return { fieldErrors };
}
