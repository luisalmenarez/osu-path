import { z } from 'zod';

import { RANGES } from './rules';

/** The chart's range in the URL (?rango=7d); anything else is the default. */
export const rangeParamSchema = z.enum(Object.keys(RANGES) as [keyof typeof RANGES]);

/** The rank the chart shows (?puesto=global); without it, rules.ts picks. */
export const rankScopeParamSchema = z
  .enum(['pais', 'global'])
  .transform((scope) => (scope === 'pais' ? ('country' as const) : ('global' as const)));
