import { describe, expect, it } from 'vitest';
import { findSecrets } from '../lib/secrets.mjs';

// Przykładowe sekrety składamy w runtime, żeby same testy nie wyglądały jak wyciek
// dla secret scanningu GitHuba i secretlinta.
const fake = (/** @type {string[]} */ ...parts) => parts.join('');

describe('wykrywanie sekretów', () => {
  it.each([
    ['klucz prywatny', fake('-----BEGIN ', 'RSA PRIVATE KEY-----')],
    ['klucz AWS', fake('const key = "AKIA', 'Z7XQ2M4N6P8R0T2V"')],
    ['token GitHub', fake('token: gh', 'p_', 'a'.repeat(36))],
    ['klucz Anthropic', fake('ANTHROPIC_API_KEY=sk-', 'ant-', 'b'.repeat(40))],
    ['sekret Entra ID', fake('secret = "abc', '8Q~', 'c'.repeat(34), '"')],
    ['Azure Storage', fake('DefaultEndpointsProtocol=https;AccountKey=', 'd'.repeat(86), '==')],
    ['hasło w connection stringu', fake('Server=db;User Id=app;Pass', 'word=Sup3rTajne!;')],
    ['hasło w URL bazy', fake('postgres://app:', 'tajnehaslo@db.example.com/app')],
    ['przypisanie w kodzie', fake('const clientSecret = "', 'x9'.repeat(10), '"')],
  ])('wykrywa: %s', (_name, content) => {
    expect(findSecrets(content)).not.toHaveLength(0);
  });

  it.each([
    'const token = await getAccessToken();',
    "headers.set('authorization', `Bearer ${token}`);",
    'PGHOST=localhost',
    'AZURE_CLIENT_ID=00000000-0000-0000-0000-000000000000',
    'password: async () => (await credential.getToken(scope)).token,',
    'const apiKey = process.env.API_KEY;',
  ])('nie zgłasza zwykłego kodu: %s', (content) => {
    expect(findSecrets(content)).toHaveLength(0);
  });

  it('pozwala świadomie wyłączyć linię komentarzem secretlint', () => {
    const line = fake('const clientSecret = "', 'x9'.repeat(10), '"; // secretlint-disable-line');
    expect(findSecrets(line)).toHaveLength(0);
  });

  it('podaje numer linii', () => {
    const content = ['a', 'b', fake('-----BEGIN ', 'PRIVATE KEY-----')].join('\n');
    expect(findSecrets(content)).toEqual([{ name: 'klucz prywatny', line: 3 }]);
  });
});
