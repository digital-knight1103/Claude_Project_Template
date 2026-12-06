---
name: add-dependency
description: Ocena i dodanie nowej paczki npm z kontrolą łańcucha dostaw (NIS2). Użyj ZAWSZE, zanim zaproponujesz `pnpm add`, oraz gdy ktoś prosi o nową bibliotekę.
---

# /add-dependency

Każda paczka to kod obcej osoby uruchamiany na naszych serwerach i komputerach. NIS2 wymaga, żebyśmy kontrolowali łańcuch dostaw.

## 1. Czy w ogóle potrzebujemy paczki?

Sprawdź po kolei i zatrzymaj się na pierwszym „tak”:

1. Czy Node.js / przeglądarka już to ma? (`fetch`, `crypto.randomUUID`, `structuredClone`, `Intl`, `URL`, `node:test`…)
2. Czy mamy już zależność, która to robi? (`zod`, `@fluentui/react-components`, `@tanstack/react-query`, `drizzle-orm`, `jose`…)
3. Czy to < 30 linii własnego, testowanego kodu? Wtedy napisz kod.

## 2. Oceń kandydata (sprawdź na npmjs.com i GitHubie, pokaż człowiekowi tabelę)

| Kryterium            | Wymaganie                                                                                 |
| -------------------- | ----------------------------------------------------------------------------------------- |
| Utrzymanie           | Wydanie w ostatnich 12 miesiącach, więcej niż 1 maintainer                                |
| Popularność          | Szeroko używana (pobrania tygodniowo, zależni) — unikaj paczek-sierot                     |
| Licencja             | MIT, Apache-2.0, BSD, ISC. GPL/AGPL/SSPL lub brak licencji → decyzja prawna, STOP         |
| Skrypty instalacyjne | Brak `postinstall` albo uzasadnienie (wtedy wpis w `allowBuilds` w `pnpm-workspace.yaml`) |
| Pochodzenie          | Publikacja z provenance (znaczek na npmjs.com) — mile widziane                            |
| Rozmiar i zależności | Mało zależności pośrednich. Frontend: wpływ na rozmiar paczki JS                          |
| Bezpieczeństwo       | Brak otwartych podatności (`pnpm audit` po dodaniu)                                       |
| Nazwa                | Dokładnie ta, o którą chodzi — sprawdź literówki (typosquatting)                          |

## 3. Dodaj (za zgodą człowieka — komenda wymaga potwierdzenia)

- Dokładna wersja, do właściwego pakietu: `pnpm --filter @app/backend add nazwa@1.2.3` (dev: `-D`).
- pnpm odrzuci wersję młodszą niż 3 dni (`minimumReleaseAge`) — to celowe. Weź poprzednią wersję, nie wyłączaj zabezpieczenia.
- Paczka chce uruchomić skrypt instalacyjny → install się zatrzyma. Dopisanie jej do `allowBuilds` to osobna decyzja człowieka.

## 4. Po dodaniu

- `pnpm audit --prod` i `pnpm check`.
- W opisie PR: dlaczego ta paczka, jakie alternatywy odrzucono, wynik tabeli z kroku 2.
