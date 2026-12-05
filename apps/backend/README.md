# apps/backend — Node.js + Fastify + Drizzle

```
src/
  routes/      handlery HTTP: walidacja (zod z packages/shared) → serwis → odpowiedź
  services/    logika biznesowa, bez dostępu do req/res
  db/
    schema.ts  schemat tabel (Drizzle) — jedyne źródło prawdy o bazie
    migrations/  generowane przez `pnpm db:generate`, nigdy pisane ręcznie na produkcji
  auth/        weryfikacja tokenu Entra ID (JWKS), sprawdzanie ról
  config/      odczyt konfiguracji; sekrety z Azure Key Vault przez DefaultAzureCredential
```

Połączenie z bazą: bez hasła. Token Entra ID (Managed Identity na Azure, `az login` lokalnie)
jest pobierany przez `@azure/identity` i podawany jako hasło połączenia do PostgreSQL.
