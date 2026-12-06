import {
  DefaultAzureCredential,
  ManagedIdentityCredential,
  type TokenCredential,
} from '@azure/identity';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import pg from 'pg';
import type { DatabaseConfig } from '../config.ts';
import * as schema from './schema.ts';

/** Typ bazy niezależny od sterownika — produkcja używa node-postgres, testy PGlite. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const POSTGRES_ENTRA_SCOPE = 'https://ossrdbms-aad.database.windows.net/.default';

/**
 * Produkcja: zawsze Managed Identity (deterministycznie, zgodnie z zaleceniem Azure SDK).
 * Development: DefaultAzureCredential (np. `az login`), gdy łączysz się z bazą w Azure przez VPN.
 */
export function createCredential(config: DatabaseConfig): TokenCredential {
  if (config.NODE_ENV === 'production') {
    if (config.AZURE_CLIENT_ID === undefined) {
      throw new Error('Brak AZURE_CLIENT_ID dla tożsamości zarządzanej');
    }
    return new ManagedIdentityCredential({ clientId: config.AZURE_CLIENT_ID });
  }
  return new DefaultAzureCredential();
}

/**
 * Pula połączeń BEZ HASŁA. Przy DB_AUTH=entra hasłem jest krótko żyjący token Entra ID,
 * pobierany przy każdym nowym połączeniu (biblioteka @azure/identity sama go cache'uje i odświeża).
 */
export function createPool(config: DatabaseConfig, credential?: TokenCredential): pg.Pool {
  const base: pg.PoolConfig = {
    host: config.PGHOST,
    port: config.PGPORT,
    database: config.PGDATABASE,
    user: config.PGUSER,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    statement_timeout: 15_000,
    application_name: 'app-backend',
  };

  if (config.DB_AUTH === 'local') return new pg.Pool(base);

  const tokenCredential = credential ?? createCredential(config);
  return new pg.Pool({
    ...base,
    ssl: { rejectUnauthorized: true },
    password: async () => {
      const accessToken = await tokenCredential.getToken(POSTGRES_ENTRA_SCOPE);
      if (accessToken === null) throw new Error('Nie udało się pobrać tokenu Entra ID dla bazy');
      return accessToken.token;
    },
  });
}

export function createDb(pool: pg.Pool): Db {
  return drizzle(pool, { schema });
}
