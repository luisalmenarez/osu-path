import 'server-only';

import * as Sentry from '@sentry/nextjs';
import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';

import type { ApiEnv } from '@/api/context';
import { AppError, badRequest, forbidden, problemResponse, toAppError } from '@/lib/api-errors';

/** The AppError for what Hono's own middleware throws (malformed JSON, CSRF). */
function fromHttpException(error: HTTPException): AppError {
  if (error.status === 400) return badRequest('El cuerpo de la petición no es válido.');
  if (error.status === 403) return forbidden();
  return new AppError(error.status, 'request_error', 'La petición no se pudo procesar.');
}

/**
 * app.onError: whatever a handler or middleware throws leaves as Problem
 * Details. A 5xx is logged and reported here, because the API answers it and
 * Next's onRequestError never sees it.
 */
export function handleError(error: Error, c: Context<ApiEnv>): Response {
  const appError =
    error instanceof HTTPException && error.status < 500
      ? fromHttpException(error)
      : toAppError(error);
  if (appError.status >= 500) {
    // Only the error's kind: a database error's text can carry the call's arguments.
    const { code } = error as { code?: unknown };
    c.var.log.error({ errorName: error.name, errorCode: code }, 'request failed');
    Sentry.captureException(error, { tags: { requestId: c.var.requestId } });
  }
  return problemResponse(appError, c.var.requestId);
}

/** app.notFound: an unknown path or method, as Problem Details too. */
export function handleNotFound(c: Context<ApiEnv>): Response {
  return problemResponse(
    new AppError(404, 'not_found', 'Esta ruta no existe en la API.'),
    c.var.requestId,
  );
}
