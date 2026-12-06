import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from 'jose';

// Weryfikacja tokenów dostępu Microsoft Entra ID (v2.0).
// NIE piszemy własnego logowania — tylko sprawdzamy token wydany przez Entra ID.

export interface Principal {
  /** Niezmienny identyfikator użytkownika w Entra ID (claim `oid`). Używaj go jako właściciela danych. */
  readonly oid: string;
  readonly tenantId: string;
  readonly name: string | undefined;
  /** Role aplikacji przypisane w Entra ID (claim `roles`). */
  readonly roles: readonly string[];
  readonly scopes: readonly string[];
}

export type VerifyToken = (token: string) => Promise<Principal>;

export class InvalidTokenError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'InvalidTokenError';
  }
}

export interface EntraVerifierOptions {
  tenantId: string;
  /** Client ID rejestracji API. Tokeny v2.0 mają w `aud` sam GUID. */
  apiClientId: string;
  requiredScope: string;
  /** Do testów: lokalny zestaw kluczy zamiast pobierania JWKS z Entra ID. */
  jwks?: JWTVerifyGetKey;
}

const stringClaim = (payload: JWTPayload, name: string): string | undefined => {
  const value = payload[name];
  return typeof value === 'string' ? value : undefined;
};

export function createEntraTokenVerifier(options: EntraVerifierOptions): VerifyToken {
  const issuer = `https://login.microsoftonline.com/${options.tenantId}/v2.0`;
  const jwks =
    options.jwks ??
    createRemoteJWKSet(
      new URL(`https://login.microsoftonline.com/${options.tenantId}/discovery/v2.0/keys`),
    );
  const audience = [options.apiClientId, `api://${options.apiClientId}`];

  return async (token) => {
    let payload: JWTPayload;
    try {
      ({ payload } = await jwtVerify(token, jwks, {
        issuer,
        audience,
        algorithms: ['RS256'],
        clockTolerance: 60,
        requiredClaims: ['exp', 'iat', 'oid', 'tid'],
      }));
    } catch (error) {
      throw new InvalidTokenError('Token jest nieprawidłowy lub wygasł', { cause: error });
    }

    const oid = stringClaim(payload, 'oid');
    const tenantId = stringClaim(payload, 'tid');
    if (oid === undefined || tenantId !== options.tenantId) {
      throw new InvalidTokenError('Token pochodzi z innej organizacji lub nie ma identyfikatora');
    }

    // Akceptujemy tylko tokeny użytkowników (delegowane), z wymaganym zakresem.
    // Tokeny aplikacji (bez `scp`) wymagają osobnej, świadomej decyzji (ADR).
    const scopes = stringClaim(payload, 'scp')?.split(' ') ?? [];
    if (!scopes.includes(options.requiredScope)) {
      throw new InvalidTokenError('Token nie zawiera wymaganego zakresu');
    }

    const rawRoles = payload['roles'];
    const roles = Array.isArray(rawRoles)
      ? rawRoles.filter((role): role is string => typeof role === 'string')
      : [];

    return { oid, tenantId, name: stringClaim(payload, 'name'), roles, scopes };
  };
}
