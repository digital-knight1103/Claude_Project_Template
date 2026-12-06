# Model zagrożeń (STRIDE) — aplikacja z szablonu

Aktualizuj przy każdej zmianie architektury (nowa integracja, upload plików, dostęp z internetu, nowe dane osobowe).

```
Użytkownik (przeglądarka, konto Entra ID)
   │ HTTPS (token v2.0 w nagłówku Authorization)
   ▼
Container Apps ingress ── VNet ──► kontener: Fastify (API + SPA) ──► PostgreSQL (prywatny, Entra ID)
                                          │                      └──► Key Vault (prywatny, RBAC)
                                          └──► Log Analytics (logi)
GitHub Actions ── OIDC ──► Azure (wdrożenie)        Claude Code ── hooki, sandbox ──► repozytorium
```

| Zagrożenie (STRIDE)                 | Przykład                                                          | Zabezpieczenie w szablonie                                                              |
| ----------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **S**poofing — podszycie się        | sfałszowany token, token z innego tenanta, token innej aplikacji  | `jose`: podpis JWKS, `iss`, `aud`, `tid`, `scp`, tylko RS256 (testy w `auth.test.ts`)   |
| **T**ampering — modyfikacja         | zmiana cudzej notatki, SQL injection, zmiana obrazu w rejestrze   | filtr po `oid`, zod + Drizzle (zapytania parametryzowane), AcrPush tylko dla pipeline'u |
| **R**epudiation — wyparcie się      | „to nie ja usunąłem dane”                                         | zdarzenia `audit: true` z `actor` (oid) i `requestId`, logi połączeń bazy               |
| **I**nformation disclosure — wyciek | IDOR, pola wewnętrzne w odpowiedzi, stack trace, sekrety w logach | 404 dla cudzych rekordów, schemat `response` jako filtr, RFC 9457, redakcja logów       |
| **D**enial of service               | zalew zapytań, duże body                                          | rate limit (300/min/IP), `bodyLimit` 100 kB, limit listy 100, timeout zapytań SQL       |
| **E**levation of privilege          | zwykły użytkownik wywołuje operację admina, aplikacja robi DDL    | `requireRole`, role z Entra ID; aplikacja w bazie tylko DML, DDL tylko „migrator”       |

## Zagrożenia związane z AI (Claude Code)

| Zagrożenie                                        | Zabezpieczenie                                                                                 |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Prompt injection (np. z treści issue, strony WWW) | `ask` dla sieci i pushy, sandbox z listą domen, Claude nie merguje i nie wdraża                |
| Wyciek sekretów do kontekstu modelu               | blokada odczytu `.env`, kluczy, katalogów poświadczeń (settings + hook); brak haseł w systemie |
| Niszczące komendy                                 | hook `guard-bash` (force push, reset --hard, rm -r, DROP…), tryb bypass wyłączony              |
| AI osłabia zabezpieczenia, żeby „przeszło”        | blokada edycji `settings.json` i hooków, `--no-verify` zablokowane, CODEOWNERS na `.claude/`   |
| Złośliwa aktualizacja skilli                      | plugin przypięty do commita, zmiana przez PR                                                   |
| Kod wygląda dobrze, ale nie robi tego, co trzeba  | TDD, review w nowej sesji innym modelem, review człowieka, testy IDOR obowiązkowe              |
| Dane firmy u dostawcy modelu                      | opcja Microsoft Foundry (ruch w tenancie Azure) — `docs/setup/claude-code.md`                  |
