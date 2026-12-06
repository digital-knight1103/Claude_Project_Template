---
name: db-migration
description: Bezpieczna zmiana struktury bazy PostgreSQL przez migracje Drizzle (expand/contract). Użyj przy każdej zmianie apps/backend/src/db/schema.ts — nowa tabela, kolumna, indeks, zmiana typu, usunięcie.
---

# /db-migration

Migracja trafia na produkcję automatycznie (Container Apps Job przed nową wersją aplikacji).
Przez chwilę działa NOWA struktura bazy ze STARĄ wersją aplikacji — każda migracja musi to wytrzymać.

## 1. Sklasyfikuj zmianę

| Zmiana                                                          | Bezpieczna od razu?                                                        |
| --------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Nowa tabela, nowy indeks, nowa kolumna nullable lub z `DEFAULT` | Tak — jeden PR                                                             |
| Nowa kolumna `NOT NULL` bez `DEFAULT`                           | Nie — 3 kroki: nullable → uzupełnij dane → `NOT NULL`                      |
| Zmiana nazwy kolumny / tabeli                                   | Nie — dodaj nową, kopiuj dane, przełącz kod, usuń starą (osobne PR-y)      |
| Usunięcie kolumny / tabeli                                      | Nie — PR 1: kod przestaje używać. PR 2 (po wdrożeniu PR 1): migracja usuwa |
| Zmiana typu kolumny                                             | Nie — jak zmiana nazwy                                                     |

Duże tabele: indeks twórz z `CONCURRENTLY` (migracja własna, patrz krok 3).

## 2. Zmień schemat i wygeneruj migrację

1. Test najpierw (TDD): test serwisu/trasy, który wymaga nowej kolumny — czerwony.
2. Zmień `apps/backend/src/db/schema.ts`.
3. `pnpm db:generate` (nazwa opisowa: `pnpm --filter @app/backend exec drizzle-kit generate --name dodaj_termin_notatki`).
4. Przeczytaj wygenerowany SQL. Szukaj: `DROP`, `ALTER ... TYPE`, `NOT NULL` bez `DEFAULT`, `RENAME`. Coś z tego jest → wróć do kroku 1.

## 3. Migracja z danymi lub własnym SQL

`pnpm --filter @app/backend exec drizzle-kit generate --custom --name uzupelnij_terminy` tworzy pusty plik SQL — wpisz w nim zapytania.
Własny SQL: idempotentny, gdzie się da (`IF NOT EXISTS`), w partiach dla dużych tabel.

## 4. Sprawdź

- `pnpm test` — testy backendu stosują wszystkie migracje na świeżej bazie (PGlite), więc złamana migracja = czerwony test.
- `pnpm --filter @app/backend db:check` — spójność metadanych migracji.
- Lokalnie na prawdziwym PostgreSQL: `pnpm db:up && pnpm db:migrate`.

## 5. Zasady, których nie łamiemy

- Nigdy `drizzle-kit push` / `drop` (hook blokuje).
- Nigdy nie zmieniasz migracji, która jest już w repozytorium (hook blokuje) — poprawka to nowa migracja.
- Migracja i kod, który jej potrzebuje, idą w jednym PR. Zmiana niszcząca — w osobnym, późniejszym PR.
- W opisie PR: co robi migracja, czy jest odwracalna, ile wierszy dotyka (szacunek).
