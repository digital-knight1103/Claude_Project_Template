# Bezpieczeństwo

Twarde blokady są w `.claude/settings.json` (deny) i `.claude/hooks/`. Ten plik mówi, jak pisać bezpieczny kod.

## Sekrety
- W repo nie ma żadnych haseł, kluczy ani connection stringów z hasłem.
- Sekrety aplikacji: Azure Key Vault, czytane przez `@azure/identity` (`DefaultAzureCredential`) + `@azure/keyvault-secrets`.
- Baza: bez hasła. Aplikacja łączy się tokenem Entra ID (Managed Identity na Azure, `az login` lokalnie).
- Zmienne `VITE_*` trafiają do przeglądarki — nigdy nie wkładaj tam sekretów.
- Nie loguj tokenów, nagłówków `Authorization`, cookies ani całych obiektów żądania.
- Zobaczysz sekret w kodzie lub historii git → zatrzymaj się i zgłoś człowiekowi.

## Logowanie i uprawnienia
- Nie piszemy własnego logowania ani własnych tokenów. Logowanie = Entra ID.
- Frontend: `@azure/msal-react`, token do API pobierany przez `acquireTokenSilent`.
- Backend: każdy endpoint weryfikuje token (podpis z JWKS Entra ID, `aud`, `iss`, `exp`) — domyślnie wymagany, wyjątek jawny i skomentowany.
- Uprawnienia przez role aplikacji z Entra ID (`roles` w tokenie), nie przez listy e-maili w kodzie.
- Sprawdzaj prawo do KONKRETNEGO rekordu (czy ten użytkownik może zobaczyć to zamówienie), nie tylko „czy zalogowany”.

## Dane wejściowe
- Każde wejście (body, query, params, headers, pliki) waliduj schematem zod z `packages/shared`.
- SQL tylko przez Drizzle lub zapytania parametryzowane. Zakaz sklejania SQL ze stringów.
- Zakaz `eval`, `new Function`, `child_process` z danymi użytkownika.
- Ścieżki plików od użytkownika: normalizuj i sprawdzaj, że nie wychodzą poza katalog bazowy.
- React: bez `dangerouslySetInnerHTML`, chyba że po sanitizacji (DOMPurify) i z komentarzem dlaczego.

## Odpowiedzi i błędy
- Klient dostaje ogólny komunikat i kod błędu; szczegóły i stack trace tylko w logach serwera.
- CORS tylko dla jawnej listy domen. Nagłówki bezpieczeństwa przez `@fastify/helmet`.

## Infrastruktura (Azure)
- PostgreSQL bez publicznego dostępu — tylko z sieci prywatnej (VNet / private endpoint).
- Każda aplikacja ma własną Managed Identity z minimalnymi uprawnieniami.

## Kiedy wołać agenta `security-auditor`
Po każdej zmianie w: logowaniu, uprawnieniach, dostępie do bazy, uploadzie plików, konfiguracji sekretów.
