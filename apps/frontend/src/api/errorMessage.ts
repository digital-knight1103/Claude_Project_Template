import { ApiError } from './client.ts';

/** Komunikat dla użytkownika: po ludzku, po polsku, bez szczegółów technicznych. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return 'Nie masz uprawnień do tych danych.';
    if (error.status >= 500) return 'Serwer jest chwilowo niedostępny. Spróbuj ponownie za chwilę.';
    return error.message;
  }
  return 'Coś poszło nie tak. Odśwież stronę.';
}
