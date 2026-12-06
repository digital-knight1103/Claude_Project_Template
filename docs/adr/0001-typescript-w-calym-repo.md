# 0001. TypeScript w całym repozytorium (Fastify + Drizzle zamiast FastAPI + SQLAlchemy)

- Status: przyjęta
- Data: 2026-12-06

## Kontekst

Zespół przechodzi z Power Apps na własny kod. Aplikacje są wewnętrzne (formularze, listy, proste procesy), działają na Azure,
firma podlega NIS2. Kod w dużej części pisze Claude Code pod nadzorem ludzi. Rozważaliśmy backend w Pythonie (FastAPI +
SQLAlchemy + Alembic) albo w TypeScripcie (Fastify + Drizzle). Frontend to w obu przypadkach React + TypeScript.

## Decyzja

Jeden język — TypeScript — na frontendzie i backendzie. Backend: Fastify 5 + Drizzle ORM. Kontrakt API jako schematy zod
w `packages/shared`, używane po obu stronach.

## Rozważane opcje

**FastAPI + SQLAlchemy + Alembic (Python)**

- \+ dojrzały ORM i narzędzie migracji, świetna automatyczna dokumentacja OpenAPI, najlepszy ekosystem do danych i AI
- − dwa języki, dwa menedżery paczek (uv + pnpm), dwa lintery, dwa sposoby testów, dwa zestawy zasad dla AI
- − typy dla frontendu trzeba generować z OpenAPI (dodatkowy krok, który może się rozjechać)
- − dwa ekosystemy paczek do pilnowania pod kątem łańcucha dostaw (PyPI + npm)

**Fastify + Drizzle (TypeScript)** — wybrana

- \+ jeden język, jeden `pnpm`, jeden ESLint, jeden Vitest, jedne zasady i skille dla Claude
- \+ ten sam schemat zod waliduje formularz w przeglądarce i dane na serwerze — zmiana pola = błąd kompilacji w obu miejscach
- \+ każdy w zespole może zmienić i frontend, i backend
- \+ jeden ekosystem paczek do kontrolowania (npm), z blokadą świeżych wersji i skryptów instalacyjnych w pnpm
- − ekosystem npm jest najczęściej atakowany (np. Shai-Hulud 2025) — dlatego `minimumReleaseAge`, `allowBuilds`, `trustPolicy`, audyt w CI
- − Drizzle jest młodszy niż SQLAlchemy/Alembic (stabilna linia 0.x; wersja 1.0 w RC) — migracje przeglądamy ręcznie i testujemy w CI

## Konsekwencje

- Gdy pojawi się zadanie typowo „danowe” (ML, ciężkie raporty), robimy osobną usługę w Pythonie z własnym ADR — nie mieszamy w tym repo.
- Backend działa w Node.js 26 bez kroku kompilacji w developmencie (natywne usuwanie typów); stąd zasada `erasableSyntaxOnly`
  (bez `enum` i `namespace`) i importy z rozszerzeniem `.ts`. Produkcyjnie backend jest pakowany przez esbuild.
- TypeScript 6.0 (a nie 7.0): typescript-eslint nie wspiera jeszcze natywnego kompilatora 7.x. Przejście — osobny PR, gdy wsparcie się pojawi.
