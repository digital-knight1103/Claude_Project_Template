import { PublicAppConfigSchema, type PublicAppConfig } from '@app/shared';
import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import type { Config } from '../../config.ts';

// Publiczna konfiguracja dla frontendu (identyfikatory Entra ID). Musi być dostępna bez logowania,
// bo frontend potrzebuje jej, żeby w ogóle zalogować użytkownika. Nie zawiera żadnych sekretów.

export const configRoutes: FastifyPluginAsyncZod<{ config: Config }> = async (app, { config }) => {
  const body: PublicAppConfig = {
    entra: {
      tenantId: config.ENTRA_TENANT_ID,
      clientId: config.ENTRA_SPA_CLIENT_ID,
      apiScope: `api://${config.ENTRA_API_CLIENT_ID}/${config.ENTRA_API_SCOPE_NAME}`,
    },
    environment: config.APP_ENVIRONMENT,
  };

  app.get(
    '/config',
    { config: { public: true }, schema: { response: { 200: PublicAppConfigSchema } } },
    async () => body,
  );
};
