import { PublicAppConfigSchema } from '@app/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ConfigSchema } from '../src/config.ts';
import { API_CLIENT_ID, createTestApp, SPA_CLIENT_ID, type TestContext } from './helpers.ts';

describe('platforma: zdrowie, konfiguracja, nagłówki bezpieczeństwa', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx.close();
  });

  it('sondy zdrowia działają bez logowania', async () => {
    const live = await ctx.app.inject({ method: 'GET', url: '/health/live' });
    const ready = await ctx.app.inject({ method: 'GET', url: '/health/ready' });

    expect(live.json()).toEqual({ status: 'ok' });
    expect(ready.json()).toEqual({ status: 'ok' });
  });

  it('udostępnia publiczną konfigurację frontendu bez sekretów', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/api/config' });
    const config = PublicAppConfigSchema.parse(response.json());

    expect(config.entra.clientId).toBe(SPA_CLIENT_ID);
    expect(config.entra.apiScope).toBe(`api://${API_CLIENT_ID}/access_as_user`);
  });

  it('nieznana trasa API wymaga logowania zamiast ujawniać, że nie istnieje', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/api/nie-ma-takiej' });

    expect(response.statusCode).toBe(401);
  });

  it('ustawia nagłówki bezpieczeństwa i nie zdradza technologii serwera', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/health/live' });

    expect(response.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(response.headers['strict-transport-security']).toBeDefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-request-id']).toBeDefined();
  });
});

describe('konfiguracja produkcyjna', () => {
  const base = {
    NODE_ENV: 'production',
    PGHOST: 'db.example',
    PGDATABASE: 'app',
    PGUSER: 'id-app',
    ENTRA_TENANT_ID: '11111111-1111-4111-8111-111111111111',
    ENTRA_API_CLIENT_ID: '22222222-2222-4222-8222-222222222222',
    ENTRA_SPA_CLIENT_ID: '33333333-3333-4333-8333-333333333333',
    AZURE_CLIENT_ID: '44444444-4444-4444-8444-444444444444',
  };

  it('nie pozwala uruchomić produkcji z lokalnym logowaniem do bazy', () => {
    expect(ConfigSchema.safeParse({ ...base, DB_AUTH: 'local' }).success).toBe(false);
  });

  it('wymaga tożsamości zarządzanej w produkcji', () => {
    const { AZURE_CLIENT_ID: _omitted, ...withoutIdentity } = base;
    expect(ConfigSchema.safeParse(withoutIdentity).success).toBe(false);
  });

  it('akceptuje kompletną konfigurację produkcyjną', () => {
    expect(ConfigSchema.safeParse(base).success).toBe(true);
  });
});
