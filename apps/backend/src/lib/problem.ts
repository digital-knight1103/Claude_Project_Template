import type { Problem, ProblemCode } from '@app/shared';
import { hasZodFastifySchemaValidationErrors } from '@fastify/type-provider-zod';
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from './errors.ts';

// Jeden format błędów dla całego API (RFC 9457). Klient nigdy nie dostaje stack trace'a,
// treści zapytania SQL ani wiadomości z wyjątków bibliotek.

const TITLES: Record<ProblemCode, string> = {
  VALIDATION_FAILED: 'Nieprawidłowe dane',
  UNAUTHENTICATED: 'Wymagane logowanie',
  FORBIDDEN: 'Brak uprawnień',
  NOT_FOUND: 'Nie znaleziono',
  CONFLICT: 'Konflikt danych',
  RATE_LIMITED: 'Zbyt wiele zapytań',
  INTERNAL_ERROR: 'Błąd serwera',
};

const codeForStatus = (status: number): ProblemCode => {
  switch (status) {
    case 401:
      return 'UNAUTHENTICATED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 429:
      return 'RATE_LIMITED';
    default:
      return status >= 400 && status < 500 ? 'VALIDATION_FAILED' : 'INTERNAL_ERROR';
  }
};

export function sendProblem(
  request: FastifyRequest,
  reply: FastifyReply,
  status: number,
  code: ProblemCode,
  extra: Pick<Problem, 'detail' | 'errors'> = {},
): FastifyReply {
  const problem: Problem = {
    type: 'about:blank',
    title: TITLES[code],
    status,
    code,
    instance: request.url.split('?')[0] ?? request.url,
    requestId: request.id,
    ...extra,
  };
  if (status === 401) reply.header('www-authenticate', 'Bearer');
  return reply.code(status).type('application/problem+json').send(problem);
}

export function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  if (hasZodFastifySchemaValidationErrors(error)) {
    const part = error.validationContext ?? 'request';
    return sendProblem(request, reply, 400, 'VALIDATION_FAILED', {
      detail: 'Dane w zapytaniu są niepoprawne',
      errors: error.validation.map((issue) => ({
        path: `${part}${issue.instancePath}`,
        message: issue.message ?? 'Niepoprawna wartość',
      })),
    });
  }

  if (error instanceof AppError) {
    return sendProblem(request, reply, error.statusCode, error.code, { detail: error.message });
  }

  const status = typeof error.statusCode === 'number' ? error.statusCode : 500;
  if (status >= 400 && status < 500) {
    request.log.info({ err: error }, 'Błąd zapytania klienta');
    return sendProblem(request, reply, status, codeForStatus(status));
  }

  request.log.error({ err: error }, 'Nieobsłużony błąd');
  return sendProblem(request, reply, 500, 'INTERNAL_ERROR', {
    detail: 'Coś poszło nie tak. Podaj identyfikator zapytania zespołowi wsparcia.',
  });
}
