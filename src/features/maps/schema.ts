import { z } from 'zod';

/*
 * The filters of /mapas, as they travel in the URL so a search can be shared
 * (?min=4.5&max=5.5&mods=dt&orden=pp). A value that doesn't parse is dropped, never an error:
 * a hand-edited link still shows the catalog.
 */

export const MOD_FILTERS = ['nm', 'dt', 'hr', 'hd'] as const;
export const SKILL_FILTERS = ['aim', 'speed', 'long'] as const;
export const SORTS = ['popular', 'stars', 'pp'] as const;

type Param = string | string[] | undefined;
const first = (value: unknown) => (Array.isArray(value) ? value[0] : value);
const blank = (value: unknown) => {
  const one = first(value);
  return typeof one === 'string' && one.trim() !== '' ? one.trim() : undefined;
};

const upTo = (max: number) =>
  z.preprocess(blank, z.coerce.number().min(0).max(max).optional()).catch(undefined);

/** Seconds, typed as "1:30" or "90". */
const seconds = z
  .preprocess((value) => {
    const text = blank(value);
    const clock = text && /^(\d{1,2}):([0-5]\d)$/.exec(text);
    return clock ? Number(clock[1]) * 60 + Number(clock[2]) : text;
  }, z.coerce.number().min(0).max(3600).optional())
  .catch(undefined);

const oneOf = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(blank, z.enum(values).optional()).catch(undefined);

export const filtersSchema = z.object({
  /** Stars with mods. */
  min: upTo(15),
  max: upTo(15),
  'bpm-min': upTo(1000),
  'bpm-max': upTo(1000),
  /** Effective length, in seconds. */
  'dur-min': seconds,
  'dur-max': seconds,
  mods: oneOf(MOD_FILTERS),
  habilidad: oneOf(SKILL_FILTERS),
  orden: z.preprocess(blank, z.enum(SORTS)).catch('popular'),
  /** How many pages of results are on view. */
  pagina: z.preprocess(blank, z.coerce.number().int().min(1).max(50)).catch(1),
});

export type Filters = z.infer<typeof filtersSchema>;

/** The filters in the page's search params. */
export const parseFilters = (params: Record<string, Param>): Filters => filtersSchema.parse(params);

/** A set's page: its ID, and the difficulty and mods it opens on (?b=123&m=DTHD, NM without). */
export const setParamSchema = z.coerce.number().int().positive().max(2_147_483_647);
export const selectionSchema = z.object({
  b: z.preprocess(blank, z.coerce.number().int().positive().optional()).catch(undefined),
  m: z
    .preprocess(
      blank,
      z
        .string()
        .regex(/^(NM|([A-Z]{2}){1,6})$/)
        .optional(),
    )
    .transform((mods) => (mods === 'NM' ? '' : mods))
    .catch(undefined),
});
