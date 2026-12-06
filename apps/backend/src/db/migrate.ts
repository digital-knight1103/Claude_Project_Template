import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { z } from 'zod';
import { loadDatabaseConfig } from '../config.ts';
import { createPool } from './client.ts';

// Uruchamiane przez pipeline wdrożenia jako Azure Container Apps Job — NIGDY ręcznie na produkcji.
// Job działa na osobnej tożsamości „migrator” (administrator Entra bazy). Aplikacja dostaje
// tylko prawa do danych (SELECT/INSERT/UPDATE/DELETE) — zasada najmniejszych uprawnień.

const AppRoleSchema = z.object({
  /** Nazwa tożsamości zarządzanej aplikacji (rola w PostgreSQL). */
  APP_DB_ROLE_NAME: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,63}$/)
    .optional(),
  /** Object ID (principal ID) tej tożsamości w Entra ID. */
  APP_DB_ROLE_OBJECT_ID: z.uuid().optional(),
  MIGRATIONS_DIR: z.string().optional(),
});

async function ensureAppRole(pool: pg.Pool, roleName: string, objectId: string): Promise<void> {
  const role = pg.escapeIdentifier(roleName);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [roleName]);
    if (existing.rowCount === 0) {
      // Funkcja Azure Database for PostgreSQL: rola powiązana z tożsamością Entra (bez hasła).
      await client.query(
        'SELECT * FROM pg_catalog.pgaadauth_create_principal_with_oid($1, $2, $3, false, false)',
        [roleName, objectId, 'service'],
      );
    }
    await client.query(`GRANT USAGE ON SCHEMA public TO ${role}`);
    await client.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${role}`,
    );
    await client.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${role}`);
    await client.query(
      `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${role}`,
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

const config = loadDatabaseConfig();
const extra = AppRoleSchema.parse(process.env);
const migrationsFolder =
  extra.MIGRATIONS_DIR ?? fileURLToPath(new URL('../../drizzle', import.meta.url));

const pool = createPool(config);
try {
  await migrate(drizzle(pool), { migrationsFolder });
  console.info('Migracje zastosowane');

  if (
    config.DB_AUTH === 'entra' &&
    extra.APP_DB_ROLE_NAME !== undefined &&
    extra.APP_DB_ROLE_OBJECT_ID !== undefined
  ) {
    await ensureAppRole(pool, extra.APP_DB_ROLE_NAME, extra.APP_DB_ROLE_OBJECT_ID);
    console.info('Uprawnienia roli aplikacji zaktualizowane');
  }
} finally {
  await pool.end();
}
