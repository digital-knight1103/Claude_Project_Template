---
paths:
  - '**/*.test.ts'
  - '**/*.test.tsx'
  - '**/test/**'
---

# Testy (Vitest)

- TDD: najpierw test (czerwony), potem kod (zielony), potem porządki. Bug → najpierw test, który go pokazuje.
- Backend: testy przez `app.inject()` na prawdziwym PostgreSQL w procesie (PGlite, `test/helpers.ts`) — z tymi samymi migracjami co produkcja.
- Tokeny w testach: `createTestIssuer()` — lokalny klucz RSA zamiast Entra ID. Nigdy prawdziwe tokeny.
- Każda nowa trasa ma testy: 401 bez tokenu, 400 dla złych danych, 404 dla cudzego rekordu (IDOR), ścieżka szczęśliwa.
- Frontend: Testing Library — szukaj po roli i etykiecie (`getByRole('button', { name: … })`), nie po klasach i stanie.
- Nazwa testu opisuje zachowanie po polsku: `it('zwraca 404, gdy notatka należy do innego użytkownika')`.
- Mockuj tylko granice (sieć, czas, zewnętrzne API). Nie mockuj tego, co testujesz.
- Przykładowe sekrety w testach składaj w runtime (`['AKIA', '…'].join('')`), żeby nie uruchamiać skanerów sekretów.
- Nigdy nie usuwaj, nie pomijaj (`.skip`) i nie osłabiaj testu, żeby przeszedł.
