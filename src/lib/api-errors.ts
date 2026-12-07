import { z } from 'zod';

import { isUniqueViolation } from '@/lib/prisma-errors';

/*
 * The one error response of the API: Problem Details (RFC 9457), with the
 * `code` a client can branch on and the request's id, which is also in the
 * log line. An AppError says what the caller can fix; anything else is a 500
 * whose detail never leaves the server.
 */

/** Each field's messages. */
export type FieldMessages = Partial<Record<string, string[]>>;

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** Each field's messages, in a failed validation. */
    readonly details?: FieldMessages,
    /** Headers the response carries, such as Retry-After. */
    readonly headers?: Record<string, string>,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const badRequest = (message: string, details?: FieldMessages) =>
  new AppError(400, 'bad_request', message, details);
export const unauthorized = () =>
  new AppError(401, 'unauthorized', 'Inicia sesión para continuar.');
export const forbidden = () => new AppError(403, 'forbidden', 'No tienes permiso para hacer esto.');
export const notFound = (what: string) => new AppError(404, 'not_found', `${what} no existe.`);
export const conflict = (message: string) => new AppError(409, 'conflict', message);

/** Zod's messages in Spanish, passed per parse instead of changing Zod for the whole process. */
export const SPANISH = { error: z.locales.es().localeError };

type ErrorMap = (issue: z.core.$ZodRawIssue) => { message: string } | string | undefined | null;

function messageOf(map: ErrorMap, issue: z.core.$ZodRawIssue): string | undefined {
  const result = map(issue);
  return typeof result === 'string' ? result : (result?.message ?? undefined);
}

function valueAt(input: unknown, path: readonly PropertyKey[]): unknown {
  let value = input;
  for (const key of path) {
    if (typeof value !== 'object' || value === null) return undefined;
    value = (value as Record<PropertyKey, unknown>)[key];
  }
  return value;
}

/**
 * An error from a parse that couldn't take SPANISH (Hono's validator parses
 * on its own), with Zod's default messages in Spanish. A message the schema
 * wrote itself stays. `input` is what was parsed: an issue doesn't keep its
 * value, and some messages name its type.
 */
export function inSpanish(error: z.core.$ZodError, input: unknown): z.ZodError {
  const english = z.locales.en().localeError as ErrorMap;
  const spanish = SPANISH.error as ErrorMap;
  return new z.ZodError(
    error.issues.map((issue) => {
      const raw = { ...issue, input: valueAt(input, issue.path) } as z.core.$ZodRawIssue;
      if (issue.message !== messageOf(english, raw)) return issue;
      return { ...issue, message: messageOf(spanish, raw) ?? issue.message };
    }),
  );
}

/** A 400 naming the first field that failed, with every field's messages in `errors`. */
export function validationError(error: z.ZodError): AppError {
  const first = error.issues[0];
  const where = first?.path.length ? `${first.path.join('.')}: ` : '';
  return new AppError(
    400,
    'validation_error',
    `${where}${first?.message ?? 'Datos inválidos'}`,
    z.flattenError(error).fieldErrors,
  );
}

const TITLES: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  413: 'Content Too Large',
  422: 'Unprocessable Content',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
};

/** The body of every error response. Also the `Problem` schema of the OpenAPI document. */
export const ProblemSchema = z
  .object({
    type: z.string(),
    title: z.string(),
    status: z.number().int(),
    detail: z.string(),
    code: z.string().meta({ description: 'Estable: un cliente puede decidir con él.' }),
    requestId: z.string().meta({ description: 'El mismo de la cabecera x-request-id y del log.' }),
    errors: z
      .partialRecord(z.string(), z.array(z.string()))
      .optional()
      .meta({ description: 'Los mensajes de cada campo, en una validación fallida.' }),
  })
  .meta({ id: 'Problem', description: 'Problem Details (RFC 9457).' });

export type ProblemDetails = z.infer<typeof ProblemSchema>;

/** The AppError an error stands for: itself, a known database refusal, or a 500. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof z.ZodError) return validationError(error);
  if (isUniqueViolation(error)) return conflict('Ya existe un registro con esos datos.');
  return new AppError(
    500,
    'internal_error',
    'Algo falló de nuestro lado. Intenta de nuevo; si sigue pasando, comparte el requestId.',
  );
}

export function problemResponse(error: AppError, requestId: string): Response {
  const body: ProblemDetails = {
    type: 'about:blank',
    title: TITLES[error.status] ?? 'Error',
    status: error.status,
    detail: error.message,
    code: error.code,
    requestId,
    ...(error.details === undefined ? {} : { errors: error.details }),
  };
  return Response.json(body, {
    status: error.status,
    headers: {
      ...error.headers,
      'content-type': 'application/problem+json',
      'x-request-id': requestId,
    },
  });
}
