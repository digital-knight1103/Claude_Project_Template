import { z } from 'zod';

// Konfiguracja jest walidowana przy starcie. Brak lub błędna zmienna = aplikacja nie wstaje.
// Tu nie ma żadnych haseł: baza używa tokenu Entra ID (Managed Identity), a sekrety
// zewnętrznych usług trafiają do zmiennych środowiskowych z Azure Key Vault (referencje w Container Apps).

const booleanFromString = z.enum(['true', 'false']).transform((value) => value === 'true');

const databaseShape = {
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  /** `entra` = token Entra ID (Azure). `local` = lokalny PostgreSQL z docker compose, tylko do developmentu. */
  DB_AUTH: z.enum(['entra', 'local']).default('entra'),
  PGHOST: z.string().min(1),
  PGPORT: z.coerce.number().int().min(1).max(65535).default(5432),
  PGDATABASE: z.string().min(1),
  /** Przy DB_AUTH=entra: nazwa tożsamości (Managed Identity) w Entra ID. */
  PGUSER: z.string().min(1),
  /** Client ID tożsamości zarządzanej przypisanej do kontenera (user-assigned Managed Identity). */
  AZURE_CLIENT_ID: z.uuid().optional(),
};

function productionGuards(
  config: { NODE_ENV: string; DB_AUTH: string; AZURE_CLIENT_ID?: string | undefined },
  ctx: z.RefinementCtx,
): void {
  if (config.NODE_ENV !== 'production') return;
  if (config.DB_AUTH !== 'entra') {
    ctx.addIssue({
      code: 'custom',
      path: ['DB_AUTH'],
      message: 'W produkcji baza wymaga logowania Entra ID (DB_AUTH=entra)',
    });
  }
  if (config.AZURE_CLIENT_ID === undefined) {
    ctx.addIssue({
      code: 'custom',
      path: ['AZURE_CLIENT_ID'],
      message: 'W produkcji wymagany jest Client ID tożsamości zarządzanej',
    });
  }
}

export const DatabaseConfigSchema = z.object(databaseShape).superRefine(productionGuards);
export type DatabaseConfig = z.infer<typeof DatabaseConfigSchema>;

export const ConfigSchema = z
  .object({
    ...databaseShape,
    APP_ENVIRONMENT: z
      .enum(['development', 'test', 'staging', 'production'])
      .default('development'),
    HOST: z.string().default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    /** true tylko za zaufanym reverse proxy (ingress Azure Container Apps). */
    TRUST_PROXY: booleanFromString.default(false),
    /** Katalog ze zbudowanym frontendem. Ustawiany w obrazie kontenera. */
    STATIC_DIR: z.string().min(1).optional(),
    ENTRA_TENANT_ID: z.uuid(),
    /** Rejestracja aplikacji API (odbiorca tokenu, `aud`). */
    ENTRA_API_CLIENT_ID: z.uuid(),
    /** Rejestracja aplikacji SPA (frontend loguje się nią przez MSAL). */
    ENTRA_SPA_CLIENT_ID: z.uuid(),
    /** Zakres (scope), który musi mieć token użytkownika. */
    ENTRA_API_SCOPE_NAME: z
      .string()
      .regex(/^[\w.-]+$/)
      .default('access_as_user'),
  })
  .superRefine(productionGuards);
export type Config = z.infer<typeof ConfigSchema>;

function parse<T extends z.ZodType>(schema: T, env: NodeJS.ProcessEnv): z.infer<T> {
  const result = schema.safeParse(env);
  if (!result.success) {
    // Pokazujemy tylko nazwy zmiennych i opis błędu — nigdy wartości (mogą być wrażliwe).
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Nieprawidłowa konfiguracja aplikacji:\n${problems}`);
  }
  return result.data;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return parse(ConfigSchema, env);
}

export function loadDatabaseConfig(env: NodeJS.ProcessEnv = process.env): DatabaseConfig {
  return parse(DatabaseConfigSchema, env);
}
