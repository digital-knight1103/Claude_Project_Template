# AGENTS.md

Zasady dla agentów AI (Claude Code i innych). Krótko i twardo — szczegóły w `.claude/rules/`.
Gdy agent drugi raz popełni ten sam błąd: dopisz tu zasadę albo (lepiej) dodaj test lub regułę lintera.

## Projekt
Aplikacja wewnętrzna firmy. Monorepo, wszystko w TypeScript, menedżer pakietów `pnpm`.

```
apps/backend/     Node.js + Fastify + Drizzle (PostgreSQL), REST API
apps/frontend/    React + Vite + Fluent UI React
packages/shared/  wspólne typy i schematy zod (używane przez front i backend)
docs/agents/      konfiguracja skilli (issue tracker, etykiety, dokumenty domenowe)
docs/adr/         zapisane decyzje architektoniczne (tworzone w trakcie pracy)
GLOSSARY.md       słownik pojęć projektu (tworzony w trakcie pracy przez /grill-with-docs)
```

## Komendy
```bash
pnpm install                        # instalacja
pnpm dev                            # backend + frontend lokalnie
pnpm test                           # wszystkie testy (Vitest)
pnpm lint && pnpm typecheck         # musi przejść przed commitem
pnpm --filter backend db:generate   # nowa migracja ze zmian w schemacie
pnpm --filter backend db:migrate    # migracje lokalnie
```

## Flow pracy (skille Matta Pococka)
Nie wiesz, od czego zacząć → `/ask-matt`.
1. `/grill-with-docs` — przesłuchanie pomysłu, aż nie zostanie otwarta decyzja.
2. Duże zadanie: `/to-spec` → `/to-tickets` (issues na GitHubie). Małe: od razu `/implement`.
3. `/implement` — jeden ticket na sesję (`/clear` między ticketami); pod spodem `/tdd` i `/code-review`.
4. Trudny błąd → `/diagnosing-bugs`. Konflikt przy merge → `/resolve-conflicts`.
5. Po zadaniu → `/retro` (w tej samej sesji, przed `/clear`).
6. Przekazanie pracy komuś / do innego katalogu → `/handoff`.

## Twarde zasady
1. Jedno zadanie (ticket) = jedna sesja. Review w nowej sesji, nigdy tam, gdzie pisany był kod.
2. Najpierw test, potem kod. Błąd naprawiasz od testu, który go pokazuje.
3. Typy i schematy danych wymieniane między frontem a backendem są TYLKO w `packages/shared`.
4. Każde wejście z zewnątrz waliduj schematem zod z `packages/shared`.
5. Zmiany w bazie wyłącznie przez migracje Drizzle w kodzie. Nigdy ręcznie na bazie, nigdy na produkcji.
6. Zero sekretów w repo, kodzie, logach i odpowiedziach. Sekrety są w Azure Key Vault.
7. Nie piszemy własnego logowania. Logowanie = Entra ID (MSAL na froncie, weryfikacja tokenu na backendzie).
8. UI składamy z komponentów Fluent UI. Żadnego własnego CSS z kolorami ani pikselami.
9. Nie dodawaj zależności bez pytania.
10. Nie pushuj, nie merguj, nie usuwaj gałęzi. To robi człowiek.
11. Lockfile (`pnpm-lock.yaml`) nigdy nie jest edytowany ręcznie — tylko `pnpm install`.
12. Małe zmiany: jeden PR = jedna rzecz, najlepiej < 400 linii.
13. Nie usuwaj ani nie osłabiaj testu, żeby przeszedł. Zły test → powiedz to.
14. Gdy czegoś nie wiesz — zapytaj. Dokumentację bibliotek sprawdzaj przez Context7.
15. Nie mów „gotowe”, dopóki nie uruchomisz `pnpm lint && pnpm typecheck && pnpm test` i nie pokażesz wyniku.

## Agent skills

### Issue tracker

Issues i specyfikacje są w GitHub Issues tego repo (CLI `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Domyślne etykiety: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` w katalogu głównym. See `docs/agents/domain.md`.
