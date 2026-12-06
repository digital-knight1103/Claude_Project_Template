import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { z } from 'zod';

// Sondy Azure Container Apps. Publiczne (bez logowania) i bez limitu zapytań,
// bo odpytuje je platforma. Nie zwracają żadnych szczegółów o systemie.

const HealthSchema = z.object({ status: z.enum(['ok', 'unavailable']) });

export const healthRoutes: FastifyPluginAsyncZod<{
  checkDatabase: () => Promise<void>;
}> = async (app, { checkDatabase }) => {
  const routeConfig = { public: true, rateLimit: false } as const;

  app.get(
    '/health/live',
    { config: routeConfig, schema: { response: { 200: HealthSchema } } },
    async () => ({ status: 'ok' as const }),
  );

  app.get(
    '/health/ready',
    { config: routeConfig, schema: { response: { 200: HealthSchema, 503: HealthSchema } } },
    async (request, reply) => {
      try {
        await checkDatabase();
        return { status: 'ok' as const };
      } catch (error) {
        request.log.error({ err: error }, 'Baza danych niedostępna');
        return reply.code(503).send({ status: 'unavailable' as const });
      }
    },
  );
};
