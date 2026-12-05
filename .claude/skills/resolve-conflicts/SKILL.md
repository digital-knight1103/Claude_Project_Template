---
name: resolve-conflicts
description: Rozwiązuje konflikty git przy łączeniu gałęzi, rozumiejąc cel obu zmian. Użyj, gdy merge lub rebase zgłasza konflikty.
---
# /resolve-conflicts

1. `git status` — lista plików z konfliktem.
2. Lockfile (`pnpm-lock.yaml`): nie łącz ręcznie. Weź wersję z `main` (`git checkout --theirs`/`--ours` odpowiednio), potem `pnpm install`.
3. Migracje: nigdy nie łącz dwóch migracji w jedną. Zachowaj obie; jeśli kolidują numeracją — wygeneruj swoją ponownie `pnpm --filter backend db:generate`.
4. Dla każdego innego pliku:
   - przeczytaj obie strony i historię (`git log -p --merge <plik>`),
   - ustal, co KAŻDA zmiana miała osiągnąć,
   - złóż wersję, która robi obie rzeczy. Gdy cele się wykluczają — zatrzymaj się i zapytaj.
5. Po rozwiązaniu: `pnpm lint && pnpm typecheck && pnpm test`.
6. Pokaż podsumowanie: plik → co wziąłeś z każdej strony i dlaczego. Człowiek przegląda przed zakończeniem merge.
