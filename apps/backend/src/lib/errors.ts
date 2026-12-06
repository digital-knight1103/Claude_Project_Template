import type { ProblemCode } from '@app/shared';

/**
 * Błąd domenowy, który bezpiecznie trafia do klienta (komunikat jest dla użytkownika).
 * Każdy inny błąd klient widzi jako ogólne „500”, a szczegóły zostają w logach.
 */
export class AppError extends Error {
  readonly code: ProblemCode;
  readonly statusCode: number;

  constructor(code: ProblemCode, statusCode: number, message: string) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export const unauthenticated = (): AppError =>
  new AppError('UNAUTHENTICATED', 401, 'Wymagane jest zalogowanie');

export const forbidden = (): AppError =>
  new AppError('FORBIDDEN', 403, 'Brak uprawnień do tej operacji');

/**
 * Cudzy rekord zwracamy jako 404, nie 403 — atakujący nie dowie się, że rekord istnieje.
 */
export const notFound = (resource: string): AppError =>
  new AppError('NOT_FOUND', 404, `${resource} nie istnieje`);
