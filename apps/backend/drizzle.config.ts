import { defineConfig } from 'drizzle-kit';

// Tylko do generowania migracji (`pnpm db:generate`) — nie potrzebuje połączenia z bazą.
// Migracje uruchamia src/db/migrate.ts (lokalnie i w Azure Container Apps Job).
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  strict: true,
  verbose: true,
});
