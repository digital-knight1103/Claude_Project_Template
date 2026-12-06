import { buildApp } from './app.ts';
import { createEntraTokenVerifier } from './auth/entra.ts';
import { loadConfig } from './config.ts';
import { createDb, createPool } from './db/client.ts';

const config = loadConfig();
const pool = createPool(config);

const app = await buildApp({
  config,
  db: createDb(pool),
  verifyToken: createEntraTokenVerifier({
    tenantId: config.ENTRA_TENANT_ID,
    apiClientId: config.ENTRA_API_CLIENT_ID,
    requiredScope: config.ENTRA_API_SCOPE_NAME,
  }),
  checkDatabase: async () => {
    await pool.query('SELECT 1');
  },
});

// Łagodne zamykanie: Container Apps wysyła SIGTERM przed zatrzymaniem repliki.
let closing = false;
const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
  if (closing) return;
  closing = true;
  app.log.info({ signal }, 'Zamykanie serwera');
  try {
    await app.close();
    await pool.end();
  } finally {
    process.exit(0);
  }
};
process.once('SIGTERM', (signal) => void shutdown(signal));
process.once('SIGINT', (signal) => void shutdown(signal));

await app.listen({ host: config.HOST, port: config.PORT });
