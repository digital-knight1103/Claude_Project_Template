import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import type { FastifyInstance } from 'fastify';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTPayload } from 'jose';
import { buildApp } from '../src/app.ts';
import { createEntraTokenVerifier, type VerifyToken } from '../src/auth/entra.ts';
import { ConfigSchema, type Config } from '../src/config.ts';
import type { Db } from '../src/db/client.ts';
import * as schema from '../src/db/schema.ts';

// Testy działają na prawdziwym PostgreSQL uruchomionym w procesie (PGlite) —
// bez Dockera, z tymi samymi migracjami co produkcja.

export const TENANT_ID = '11111111-1111-4111-8111-111111111111';
export const API_CLIENT_ID = '22222222-2222-4222-8222-222222222222';
export const SPA_CLIENT_ID = '33333333-3333-4333-8333-333333333333';
export const USER_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const USER_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

export const testConfig: Config = ConfigSchema.parse({
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  DB_AUTH: 'local',
  PGHOST: 'localhost',
  PGDATABASE: 'test',
  PGUSER: 'test',
  ENTRA_TENANT_ID: TENANT_ID,
  ENTRA_API_CLIENT_ID: API_CLIENT_ID,
  ENTRA_SPA_CLIENT_ID: SPA_CLIENT_ID,
});

const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url));

export async function createTestDb(): Promise<{ db: Db; close: () => Promise<void> }> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });
  return { db, close: () => client.close() };
}

export interface TestIssuer {
  verifyToken: VerifyToken;
  sign: (
    claims?: JWTPayload & { oid?: string },
    options?: { expiresIn?: string },
  ) => Promise<string>;
  signWithForeignKey: (claims?: JWTPayload) => Promise<string>;
}

/** Lokalny „Entra ID”: para kluczy RSA zamiast prawdziwego JWKS. */
export async function createTestIssuer(): Promise<TestIssuer> {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const foreign = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'test-key', alg: 'RS256', use: 'sig' };

  const verifyToken = createEntraTokenVerifier({
    tenantId: TENANT_ID,
    apiClientId: API_CLIENT_ID,
    requiredScope: 'access_as_user',
    jwks: createLocalJWKSet({ keys: [jwk] }),
  });

  // Domyślne claims jak w prawdziwym tokenie v2.0; test może nadpisać każdy z nich.
  const build = (claims: JWTPayload, expiresIn: string) =>
    new SignJWT({
      iss: `https://login.microsoftonline.com/${TENANT_ID}/v2.0`,
      aud: API_CLIENT_ID,
      tid: TENANT_ID,
      oid: USER_A,
      scp: 'access_as_user',
      ...claims,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
      .setIssuedAt()
      .setExpirationTime(expiresIn);

  return {
    verifyToken,
    sign: (claims = {}, options = {}) => build(claims, options.expiresIn ?? '5m').sign(privateKey),
    signWithForeignKey: (claims = {}) => build(claims, '5m').sign(foreign.privateKey),
  };
}

export interface TestContext {
  app: FastifyInstance;
  db: Db;
  issuer: TestIssuer;
  close: () => Promise<void>;
}

export async function createTestApp(overrides: Partial<Config> = {}): Promise<TestContext> {
  const { db, close } = await createTestDb();
  const issuer = await createTestIssuer();
  const app = await buildApp({
    config: { ...testConfig, ...overrides },
    db,
    verifyToken: issuer.verifyToken,
    checkDatabase: async () => {
      await db.execute('select 1');
    },
  });
  await app.ready();
  return {
    app,
    db,
    issuer,
    close: async () => {
      await app.close();
      await close();
    },
  };
}
