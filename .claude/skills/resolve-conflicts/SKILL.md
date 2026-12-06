---
name: resolve-conflicts
description: Rozwiązuje konflikty git przy merge lub rebase, rozumiejąc cel obu zmian. Użyj, gdy git zgłasza konflikty albo gdy trzeba połączyć dużą gałąź z main.
---

# /resolve-conflicts

Konfliktu nie rozwiązujemy „wybierz moją / ich wersję”. Rozumiemy, co każda strona chciała osiągnąć, i składamy obie.

## 1. Rozpoznanie

- `git status` — lista plików w konflikcie.
- `git log --oneline --left-right HEAD...MERGE_HEAD` (przy rebase: `REBASE_HEAD`) — co przyszło z każdej strony.

## 2. Pliki generowane — nie łącz ręcznie

- **`pnpm-lock.yaml`**: uruchom `pnpm install` — pnpm sam rozwiązuje konflikty w lockfile. Potem `git add pnpm-lock.yaml`.
- **Migracje Drizzle** (`apps/backend/drizzle/`): nigdy nie łącz dwóch migracji w jedną i nigdy nie zmieniaj migracji z `main`.
  1. Weź wersję z `main` dla `drizzle/meta/*` i migracji z `main`: `git checkout main -- apps/backend/drizzle/`.
  2. Usuń (pojedynczo, `rm plik`) migrację wygenerowaną na Twojej gałęzi — jej SQL masz w historii gałęzi.
  3. Połącz zmiany w `src/db/schema.ts` (to zwykły kod — patrz krok 3).
  4. `pnpm db:generate` — powstanie jedna nowa migracja z numerem po migracjach z `main`. Przejrzyj SQL.

## 3. Każdy inny plik

1. Przeczytaj obie strony i historię: `git log -p --merge -- <plik>`.
2. Zapisz jednym zdaniem cel każdej strony („main: dodano walidację X”, „gałąź: zmieniono nazwę Y”).
3. Złóż wersję, która realizuje oba cele. Cele się wykluczają → zatrzymaj się i zapytaj człowieka.
4. Usuń znaczniki `<<<<<<<`, `=======`, `>>>>>>>`. Sprawdź: `git diff --check`.

## 4. Weryfikacja

- `pnpm check` musi przejść.
- Pokaż człowiekowi podsumowanie: plik → co wziąłeś z każdej strony i dlaczego. Człowiek przegląda wynik przed `git merge --continue` / `git rebase --continue`.
- Nie kończ merge'a ani rebase'a sam, jeśli człowiek nie przejrzał podsumowania.
