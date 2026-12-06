# Git i pull requesty

- Gałąź na zadanie: `feat/krotki-opis`, `fix/krotki-opis`. Żyje 1–2 dni, nie dwa tygodnie.
- Commity: Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`), opis po polsku.
- PR mały i o jednej rzeczy (< 400 linii). Opis wg `.github/PULL_REQUEST_TEMPLATE.md`: co, dlaczego, jak przetestowane.
- Tytuł PR = Conventional Commit (sprawdza CI) — przy squash merge staje się commitem na `main`.
- Do `main` tylko przez PR: zielone CI + 1 akceptacja (CODEOWNERS). Squash merge. Push, merge i usuwanie gałęzi robi człowiek.
- Konflikt → skill `/resolve-conflicts`. Lockfile przy konflikcie: `pnpm install` rozwiązuje go sam.
- Hooki pre-commit (Prettier, ESLint, secretlint) naprawiasz, nie omijasz.
