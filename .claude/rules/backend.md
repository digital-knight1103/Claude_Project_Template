---
paths:
  - "apps/backend/**"
  - "packages/shared/**"
---
# Backend (Fastify + Drizzle)

- Warstwy: `routes/` (walidacja → serwis → odpowiedź) · `services/` (logika, bez req/res) · `db/` (schemat i zapytania).
- Handler: najpierw `Schema.parse(...)` ze `packages/shared`, potem serwis. Zero logiki biznesowej w handlerze.
- Typy odpowiedzi API też w `packages/shared` — frontend importuje je stamtąd.
- REST: zasoby w liczbie mnogiej (`/orders`, `/orders/:id`); kody 200/201/204/400/401/403/404/409/500.
- Błąd: `{ "error": { "code": "ORDER_NOT_FOUND", "message": "..." } }`.
- Baza: zmiana schematu w `db/schema.ts` → `pnpm --filter backend db:generate` → przejrzyj wygenerowaną migrację → commit razem z kodem.
- Migracja, która usuwa kolumnę lub tabelę: dwa kroki w dwóch PR (najpierw przestań używać, potem usuń).
- Migracji na produkcji nie uruchamiasz ręcznie — robi to pipeline wdrożenia.
- Konfiguracja tylko przez moduł `config/`, walidowana zod przy starcie. Brak zmiennej = aplikacja nie startuje.
- Zapytania w pętli (N+1) są błędem — pobieraj dane jednym zapytaniem.
