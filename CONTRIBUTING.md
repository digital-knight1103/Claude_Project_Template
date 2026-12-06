# Jak wnosić zmiany

Pełny opis pracy z przykładem krok po kroku: [`docs/INSTRUKCJA.md`](docs/INSTRUKCJA.md), rozdział 7.

## Droga każdej zmiany

1. Issue na GitHubie (albo `/to-tickets` ze specyfikacji). Bez issue nie ma PR.
2. Gałąź z `main`: `feat/krotki-opis` / `fix/krotki-opis`. Żyje 1–2 dni.
3. Praca z Claude Code wg flow z `README.md` — jedno zadanie na sesję, najpierw test.
4. `pnpm check` lokalnie. Hook pre-commit formatuje i skanuje sekrety — nie omijaj go.
5. Review AI w **nowej sesji** (`/code-review`), potem PR wg szablonu.
6. CI zielone + akceptacja CODEOWNERS → **squash merge** (robi człowiek). Gałąź usuwa się sama.
7. `/retro` — czy coś zmienić w zasadach, testach lub skillach.

## Commity i tytuły PR

Conventional Commits, opis po polsku: `feat: dodaj eksport notatek do CSV`, `fix: nie gub treści przy zmianie tytułu`.
Tytuł PR sprawdza CI — przy squash merge staje się commitem na `main`.

## Konflikty

Małe PR-y i krótkie gałęzie to najlepsza ochrona. Gdy konflikt już jest: `/resolve-conflicts`.
Lockfile: `pnpm install` rozwiązuje konflikt sam. Migracje: procedura w skillu.

## Zmiany zasad dla AI

| Sytuacja                             | Co robimy                                                            |
| ------------------------------------ | -------------------------------------------------------------------- |
| Claude drugi raz robi ten sam błąd   | test / reguła ESLint / hook; jeśli się nie da — zasada w `AGENTS.md` |
| Trzeci raz tłumaczysz Claude to samo | nowy skill w `.claude/skills/<nazwa>/SKILL.md`                       |
| Zasada dotyczy tylko części repo     | plik w `.claude/rules/` z `paths:` we frontmatterze                  |
| Zmiana hooków lub `settings.json`    | tylko człowiek, przez PR z review lidera technicznego (CODEOWNERS)   |

`AGENTS.md` ma zostać krótki (≤ 15–20 zasad). Zasada, której nie da się sprawdzić automatycznie, jest słabsza niż test.

## Aktualizacja pluginu Matta Pococka

Plugin jest przypięty do konkretnego commita (`extraKnownMarketplaces` w `.claude/settings.json`), bo skille to instrukcje
wykonywane przez AI na naszym kodzie. Aktualizacja: przeczytaj zmiany w [repozytorium](https://github.com/mattpocock/skills),
zmień SHA w PR, opisz w PR, co się zmieniło.
