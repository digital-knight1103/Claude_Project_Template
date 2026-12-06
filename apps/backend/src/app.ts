import { randomUUID } from 'node:crypto';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from '@fastify/type-provider-zod';
import Fastify, { type FastifyInstance } from 'fastify';
import type { VerifyToken } from './auth/entra.ts';
import { registerAuth } from './auth/plugin.ts';
import type { Config } from './config.ts';
import type { Db } from './db/client.ts';
import { configRoutes } from './features/config/routes.ts';
import { notesRoutes } from './features/notes/routes.ts';
import { healthRoutes } from './health/routes.ts';
import { errorHandler, sendProblem } from './lib/problem.ts';

export interface AppDependencies {
  config: Config;
  db: Db;
  verifyToken: VerifyToken;
  checkDatabase: () => Promise<void>;
}

const ENTRA_LOGIN = 'https://login.microsoftonline.com';

export async function buildApp(deps: AppDependencies): Promise<FastifyInstance> {
  const { config } = deps;

  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL,
      // Druga linia obrony: nawet gdy ktoś zaloguje cały request, te pola nie trafią do logów.
      redact: {
        paths: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
        censor: '[UKRYTE]',
      },
    },
    trustProxy: config.TRUST_PROXY,
    bodyLimit: 100 * 1024,
    genReqId: () => randomUUID(),
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(errorHandler);

  app.addHook('onSend', async (request, reply) => {
    reply.header('x-request-id', request.id);
  });

  await app.register(helmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        // Fluent UI (Griffel) wstrzykuje style w runtime — stąd 'unsafe-inline' tylko dla stylów.
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        fontSrc: ["'self'", 'data:'],
        // MSAL: logowanie i ciche odświeżanie tokenów przez Entra ID.
        connectSrc: ["'self'", ENTRA_LOGIN],
        frameSrc: [ENTRA_LOGIN],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'", ENTRA_LOGIN],
        upgradeInsecureRequests: [],
      },
    },
  });

  await app.register(rateLimit, { max: 300, timeWindow: '1 minute' });

  await app.register(healthRoutes, { checkDatabase: deps.checkDatabase });

  // Wszystko pod /api wymaga zalogowania (bezpieczne domyślne). Wyjątki: `config: { public: true }`.
  await app.register(
    async (api) => {
      registerAuth(api, deps.verifyToken);
      await api.register(configRoutes, { config });
      await api.register(notesRoutes, { prefix: '/notes', db: deps.db });
      api.setNotFoundHandler((request, reply) => sendProblem(request, reply, 404, 'NOT_FOUND'));
    },
    { prefix: '/api' },
  );

  if (config.STATIC_DIR !== undefined) {
    await app.register(fastifyStatic, {
      root: config.STATIC_DIR,
      wildcard: false,
      setHeaders: (reply, filePath) => {
        // Pliki z hashem w nazwie (assets/) można cache'ować na zawsze; index.html — nigdy.
        reply.header(
          'cache-control',
          filePath.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
        );
      },
    });
    // Routing po stronie przeglądarki (SPA): nieznane ścieżki GET dostają index.html.
    app.setNotFoundHandler((request, reply) => {
      if (request.method === 'GET' && request.headers.accept?.includes('text/html') === true) {
        return reply.header('cache-control', 'no-cache').sendFile('index.html');
      }
      return sendProblem(request, reply, 404, 'NOT_FOUND');
    });
  } else {
    app.setNotFoundHandler((request, reply) => sendProblem(request, reply, 404, 'NOT_FOUND'));
  }

  return app;
}
