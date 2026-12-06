import { describe, expect, it } from 'vitest';
import { InvalidTokenError } from '../src/auth/entra.ts';
import { createTestIssuer, TENANT_ID, USER_A } from './helpers.ts';

describe('weryfikacja tokenu Entra ID', () => {
  it('akceptuje poprawny token i zwraca tożsamość użytkownika', async () => {
    const issuer = await createTestIssuer();
    const principal = await issuer.verifyToken(await issuer.sign({ roles: ['Notes.Admin'] }));

    expect(principal).toMatchObject({ oid: USER_A, tenantId: TENANT_ID, roles: ['Notes.Admin'] });
  });

  it('odrzuca wygasły token', async () => {
    const issuer = await createTestIssuer();
    const token = await issuer.sign({}, { expiresIn: '-10m' });

    await expect(issuer.verifyToken(token)).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it('odrzuca token podpisany obcym kluczem', async () => {
    const issuer = await createTestIssuer();

    await expect(issuer.verifyToken(await issuer.signWithForeignKey())).rejects.toBeInstanceOf(
      InvalidTokenError,
    );
  });

  it('odrzuca token dla innego odbiorcy (aud)', async () => {
    const issuer = await createTestIssuer();
    const token = await issuer.sign({ aud: 'inna-aplikacja' });

    await expect(issuer.verifyToken(token)).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it('odrzuca token z innej organizacji (tid)', async () => {
    const issuer = await createTestIssuer();
    const token = await issuer.sign({ tid: '99999999-9999-4999-8999-999999999999' });

    await expect(issuer.verifyToken(token)).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it('odrzuca token bez wymaganego zakresu (scope)', async () => {
    const issuer = await createTestIssuer();
    const token = await issuer.sign({ scp: 'User.Read' });

    await expect(issuer.verifyToken(token)).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it('odrzuca token niepodpisany (alg: none)', async () => {
    const issuer = await createTestIssuer();
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const unsigned = `${encode({ alg: 'none' })}.${encode({ oid: USER_A, tid: TENANT_ID })}.`;

    await expect(issuer.verifyToken(unsigned)).rejects.toBeInstanceOf(InvalidTokenError);
  });
});
