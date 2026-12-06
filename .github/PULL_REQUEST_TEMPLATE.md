## Co

<!-- 1–2 zdania: co zmienia ten PR. -->

## Dlaczego

<!-- Link do issue (Closes #123) i powód zmiany. -->

## Jak przetestowane

<!-- Jakie testy dodano / zmieniono. Co sprawdzono ręcznie i jak. -->

## Ryzyko i wdrożenie

<!-- Migracja bazy? Odwracalna? Nowa zmienna środowiskowa / zmiana infra? Wpływ na uprawnienia lub dane osobowe? Jeśli nie — „brak”. -->

## Checklista

- [ ] `pnpm check` przechodzi lokalnie
- [ ] Testy dodane lub zaktualizowane (dla nowych danych: test „użytkownik B nie widzi danych A”)
- [ ] Zmiany w bazie tylko przez migrację, przejrzałem wygenerowany SQL
- [ ] Brak sekretów, haseł i tokenów w kodzie i logach
- [ ] Review AI zrobione w NOWEJ sesji (`/code-review`), uwagi rozpatrzone
- [ ] PR jest mały i dotyczy jednej rzeczy
