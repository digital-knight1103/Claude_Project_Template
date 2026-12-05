# apps/frontend — React + Vite + Fluent UI React

```
src/
  app/         FluentProvider z motywem firmy, routing, MsalProvider
  auth/        konfiguracja MSAL (Entra ID), pobieranie tokenu do API
  api/         klient API — typy i schematy z packages/shared
  features/    ekrany pogrupowane według funkcji (np. features/orders/)
  components/  własne komponenty złożone z klocków Fluent UI
  theme/       motyw: kolor marki → createLightTheme / createDarkTheme
```
