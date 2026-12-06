---
paths:
  - 'apps/backend/**'
  - 'packages/shared/**'
---

# Backend (Fastify + Drizzle)

- Wzorzec do kopiowania: `src/features/notes/` (trasy → serwis) + `test/notes.test.ts`.
- `routes.ts`: schemat z `@app/shared` w `schema` (params, body, response) → serwis → odpowiedź. Zero logiki biznesowej w handlerze.
- Schemat `response` jest obowiązkowy — działa jak filtr: pola spoza schematu (np. `ownerId`) nie wyjdą do klienta.
- `service.ts`: logika, bez `request`/`reply`. Przyjmuje `Db` (typ niezależny od sterownika, więc testy idą na PGlite).
- Tożsamość: `requirePrincipal(request)`; rola: `requireRole(request, 'Nazwa.Roli')`. Role definiujemy w Entra ID, nie w kodzie.
- Błędy: rzucaj `notFound()`, `forbidden()` albo `new AppError(...)` z `src/lib/errors.ts`. Format odpowiedzi (RFC 9457) robi `errorHandler`.
- Zdarzenia ważne dla bezpieczeństwa i audytu loguj tak: `request.log.info({ audit: true, event: 'note.deleted', actor, noteId })`. Nigdy nie loguj tokenów, nagłówków ani całych obiektów `request`/`body`.
- Konfiguracja tylko przez `src/config.ts` (zod). Nowa zmienna → schemat + `.env.example` + parametr w `infra/`.
- Zapytania w pętli (N+1) są błędem. Listy zawsze z `limit`.
- Import względny z rozszerzeniem `.ts` (Node uruchamia TypeScript natywnie): `import { x } from './x.ts'`.
- Bez `enum`, `namespace` i parameter properties — tylko składnia, którą da się „wymazać” (`erasableSyntaxOnly`).
