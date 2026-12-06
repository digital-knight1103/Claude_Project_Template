import type { FastifyInstance, FastifyRequest } from 'fastify';
import { forbidden, unauthenticated } from '../lib/errors.ts';
import type { Principal, VerifyToken } from './entra.ts';

declare module 'fastify' {
  interface FastifyRequest {
    principal: Principal | null;
  }
  interface FastifyContextConfig {
    /** Trasa dostępna bez logowania. Każdy wyjątek musi mieć komentarz „dlaczego”. */
    public?: boolean;
  }
}

/**
 * Bezpieczne domyślne: KAŻDA trasa w kontekście, w którym to zarejestrowano, wymaga ważnego tokenu.
 * Wyjątek tylko jawnie: `config: { public: true }`.
 */
export function registerAuth(app: FastifyInstance, verifyToken: VerifyToken): void {
  app.decorateRequest('principal', null);

  app.addHook('onRequest', async (request) => {
    if (request.routeOptions.config.public === true) return;

    const header = request.headers.authorization;
    if (header?.startsWith('Bearer ') !== true) throw unauthenticated();

    try {
      request.principal = await verifyToken(header.slice('Bearer '.length).trim());
    } catch (error) {
      // Zdarzenie bezpieczeństwa do logów (NIS2: monitorowanie). Nigdy nie logujemy samego tokenu.
      request.log.warn(
        {
          audit: true,
          event: 'auth.token_rejected',
          reason: error instanceof Error ? error.message : 'unknown',
        },
        'Odrzucono token dostępu',
      );
      throw unauthenticated();
    }
  });
}

export function requirePrincipal(request: FastifyRequest): Principal {
  if (request.principal === null) throw unauthenticated();
  return request.principal;
}

export function requireRole(request: FastifyRequest, role: string): Principal {
  const principal = requirePrincipal(request);
  if (!principal.roles.includes(role)) throw forbidden();
  return principal;
}
