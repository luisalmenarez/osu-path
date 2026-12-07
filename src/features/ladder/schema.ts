import { z } from 'zod';

/** The goal in the URL (?meta=500): a country rank, whole and positive; rules.ts checks the rest. */
export const goalParamSchema = z
  .string()
  .regex(/^\d{1,5}$/)
  .transform(Number);
