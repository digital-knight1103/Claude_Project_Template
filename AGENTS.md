# AGENTS.md

Zasady dla agentów AI w tym repo. Krótko i twardo — szczegóły w `.claude/rules/` (ładują się same, gdy pracujesz w danym katalogu).
Agent drugi raz zrobił ten sam błąd → dopisz tu zasadę. Lepiej: test, regułę ESLint albo hook — bo zasady w tekście model czasem pomija, a test nigdy.

## Projekt

Wewnętrzna aplikacja firmy objętej NIS2 (ustawa o KSC). TypeScript wszędzie, `pnpm`, Azure Container Apps.

```
apps/backend/     Fastify + Drizzle (PostgreSQL), REST pod /api   wzorzec: src/features/notes/
apps/frontend/    React + Vite + Fluent UI v9 + MSAL              wzorzec: src/features/notes/
packages/shared/  schematy zod = kontrakt API (jedyne źródło typów front ↔ back)
infra/            Bicep (Azure)           docs/adr/   decyzje architektoniczne
```

## Komendy

```bash
pnpm install                    # zależności (blokuje paczki młodsze niż 3 dni i skrypty postinstall)
pnpm db:up && pnpm db:migrate   # lokalny PostgreSQL (docker compose) + migracje
pnpm dev                        # backend :3000 + frontend :5173
pnpm test                       # wszystkie testy (Vitest), także testy hooków bezpieczeństwa
pnpm check                      # format + lint + typecheck + test — musi przejść przed commitem i PR
pnpm db:generate                # nowa migracja po zmianie apps/backend/src/db/schema.ts
```

## Twarde zasady

1. Jedno zadanie = jedna sesja. Review zawsze w nowej sesji (najlepiej innym modelem), nigdy tam, gdzie pisany był kod.
2. Najpierw test, potem kod. Błąd naprawiasz od testu, który go pokazuje (czerwony → zielony).
3. Nie mów „gotowe”, dopóki `pnpm check` nie przejdzie. Pokaż wynik.
4. Kontrakt API (schematy, typy) tylko w `packages/shared`. Backend waliduje nim wejście i wyjście, frontend odpowiedzi i formularze.
5. Każda trasa pod `/api` wymaga logowania Entra ID. Wyjątek tylko jawnie: `config: { public: true }` + komentarz „dlaczego”.
6. Dane użytkownika zawsze filtrujesz po właścicielu (`principal.oid`). Cudzy rekord = 404. Test „użytkownik B nie widzi danych A” jest obowiązkowy.
7. Zero sekretów w kodzie, testach, logach i odpowiedziach API. Konfiguracja: zmienne środowiskowe walidowane w `config.ts`. Sekrety: Azure Key Vault. Baza: Managed Identity, bez haseł.
8. Nie piszemy własnego logowania, kryptografii ani parserów tokenów — MSAL, `jose`, `zod`, Fluent UI.
9. Baza tylko przez migracje: zmień `schema.ts` → `pnpm db:generate` → przejrzyj SQL. Nigdy `drizzle-kit push`, nigdy ręcznie, nigdy nie zmieniaj zacommitowanej migracji.
10. UI tylko z komponentów Fluent UI v9 i `tokens` — zero własnych kolorów i pikseli. Każdy widok z danymi ma 4 stany: ładowanie, błąd, pusto, dane.
11. Nowa zależność tylko przez `/add-dependency` i za zgodą człowieka. Lockfile generuje `pnpm install`, nigdy ręcznie.
12. Nie pushujesz na `main`, nie mergujesz PR-ów, nie usuwasz gałęzi, nie omijasz hooków (`--no-verify`). To robi człowiek.
13. Nie usuwasz ani nie osłabiasz testu, reguły lintera czy zabezpieczenia, żeby coś przeszło. Test jest zły → powiedz to.
14. Mały PR = jedna rzecz (< 400 linii). Commity: Conventional Commits, opis po polsku (`feat: dodaj eksport notatek`).
15. Nie wiesz — pytasz. Dokumentację bibliotek sprawdzasz w Context7, Azure w Microsoft Learn MCP — nie z pamięci.

## Flow pracy

Skille Matta Pococka (plugin przypięty do sprawdzonej wersji w `.claude/settings.json`). Nie wiesz, od czego zacząć → `/ask-matt`.

```
pomysł → /grill-with-docs → duże? /to-spec → /to-tickets → /implement (ticket = sesja, potem /clear) → PR → /retro
                            małe? ───────────────────────→ /implement ─────────────────────────────→ PR → /retro
```

Trudny błąd → `/diagnosing-bugs`. Konflikt → `/resolve-conflicts`. Zmiana bazy → `/db-migration`. Nowa paczka → `/add-dependency`.
Przekazanie pracy → `/handoff`. Zmiany w logowaniu, uprawnieniach, danych → agent `security-auditor`.

## Agent skills

### Issue tracker

Zadania i specyfikacje to GitHub Issues tego repo (CLI `gh`). Szczegóły: `docs/agents/issue-tracker.md`.

### Triage labels

Etykiety: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. Szczegóły: `docs/agents/triage-labels.md`.

### Domain docs

Jeden kontekst: `GLOSSARY.md` + `docs/adr/` w katalogu głównym. Szczegóły: `docs/agents/domain.md`.
