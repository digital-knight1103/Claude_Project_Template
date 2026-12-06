# Bezpieczeństwo (NIS2)

Twarde blokady: `.claude/settings.json` (deny/ask, sandbox) i `.claude/hooks/` (testowane w CI). Ten plik mówi, jak pisać bezpieczny kod.

## Sekrety

- W repo nie ma haseł, kluczy, tokenów ani connection stringów z hasłem. Hook blokuje zapis czegoś, co wygląda na sekret.
- Baza: token Entra ID (Managed Identity), bez hasła. Inne sekrety: Azure Key Vault → referencja w Container Apps → zmienna środowiskowa.
- Zobaczysz sekret w kodzie lub historii git → zatrzymaj się i zgłoś człowiekowi (trzeba go unieważnić, samo usunięcie nie wystarczy).

## Tożsamość i uprawnienia

- Logowanie: wyłącznie Entra ID. Backend sprawdza podpis (JWKS), `iss`, `aud`, `exp`, `tid` i zakres `scp` — gotowe w `src/auth/entra.ts`.
- Uprawnienia: role aplikacji z Entra ID (`roles` w tokenie). Nie trzymamy list e-maili ani loginów w kodzie.
- Sprawdzaj prawo do KONKRETNEGO rekordu (właściciel), nie tylko „czy zalogowany”. Brak prawa do rekordu = 404.

## Dane wejściowe i wyjściowe

- Każde wejście (body, params, query, nagłówki, pliki) ma schemat zod. Odpowiedź też — schemat odcina pola, których klient nie powinien widzieć.
- SQL tylko przez Drizzle (parametryzowane). Zakaz sklejania SQL ze stringów, `sql.raw()` z danymi użytkownika, `eval`, `new Function`, `child_process` z danymi użytkownika.
- Ścieżki plików od użytkownika: normalizuj i sprawdzaj, że nie wychodzą poza katalog bazowy. Upload: limit rozmiaru i typu.
- Klient dostaje ogólny komunikat i `code`. Stack trace, SQL i treść wyjątków tylko w logach.
- Żądania do zewnętrznych URL-i z danych użytkownika (SSRF) — tylko z listy dozwolonych hostów.

## Logi (wykrywanie incydentów)

- Zdarzenia bezpieczeństwa (odrzucony token, odmowa dostępu, usunięcie danych, zmiana uprawnień) logujemy z `audit: true`.
- Logi idą do Log Analytics. Nie logujemy danych osobowych ponad `oid`, ani tokenów, haseł, treści formularzy.

## Kiedy wołać agenta `security-auditor`

Po każdej zmianie w: logowaniu, uprawnieniach, dostępie do bazy, uploadzie plików, konfiguracji, nagłówkach HTTP, `infra/`.
