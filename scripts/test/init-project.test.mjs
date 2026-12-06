import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { initProject, validateOptions } from '../init-project.mjs';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const FILES = [
  'package.json',
  'apps/frontend/index.html',
  'apps/frontend/src/app/appInfo.ts',
  'infra/main.staging.bicepparam',
  'infra/main.production.bicepparam',
  '.github/CODEOWNERS',
  '.github/ISSUE_TEMPLATE/config.yml',
  'README.md',
  'SECURITY.md',
];

/** @type {string[]} */
const dirs = [];
function copyOfTemplate() {
  const dir = mkdtempSync(path.join(tmpdir(), 'init-project-'));
  dirs.push(dir);
  for (const file of FILES) cpSync(path.join(repoRoot, file), path.join(dir, file));
  return dir;
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const options = {
  nazwa: 'wnioski',
  tytul: 'Wnioski urlopowe',
  repo: 'acme/wnioski',
  wlasciciel: '@acme/zespol-wnioski',
  email: 'security@acme.pl',
};
const read = (/** @type {string} */ dir, /** @type {string} */ file) =>
  readFileSync(path.join(dir, file), 'utf8');

describe('pnpm init:project', () => {
  it('ustawia tożsamość projektu we wszystkich plikach', async () => {
    const dir = copyOfTemplate();

    const changed = await initProject(dir, options);

    expect(changed).toHaveLength(FILES.length);
    expect(JSON.parse(read(dir, 'package.json')).name).toBe('wnioski');
    expect(read(dir, 'apps/frontend/index.html')).toContain('<title>Wnioski urlopowe</title>');
    expect(read(dir, 'apps/frontend/src/app/appInfo.ts')).toContain(
      "APP_TITLE = 'Wnioski urlopowe'",
    );
    for (const env of ['staging', 'production']) {
      const params = read(dir, `infra/main.${env}.bicepparam`);
      expect(params).toContain("param appName = 'wnioski'");
      expect(params).toContain("param githubRepository = 'acme/wnioski'");
    }
    const owners = read(dir, '.github/CODEOWNERS');
    expect(owners).toContain('*                         @acme/zespol-wnioski');
    expect(owners).not.toMatch(/^[^#].*@digital-knight1103/m);
    expect(read(dir, '.github/ISSUE_TEMPLATE/config.yml')).toContain(
      'github.com/acme/wnioski/security',
    );
    expect(read(dir, 'README.md')).toMatch(/^# Wnioski urlopowe\n\n> Projekt utworzony z szablonu/);
    expect(read(dir, 'SECURITY.md')).toContain('`security@acme.pl`');
  });

  it('można uruchomić ponownie — zmienia tylko to, co inne', async () => {
    const dir = copyOfTemplate();
    await initProject(dir, options);

    const changed = await initProject(dir, { ...options, tytul: 'Urlopy' });

    expect(changed.sort()).toEqual(
      ['README.md', 'apps/frontend/index.html', 'apps/frontend/src/app/appInfo.ts'].sort(),
    );
    expect(read(dir, 'README.md').match(/Projekt utworzony z szablonu/g)).toHaveLength(1);
  });

  it.each([
    [{ nazwa: 'Wnioski' }, '--nazwa'],
    [{ nazwa: 'bardzodluganazwa' }, '--nazwa'],
    [{ tytul: '<script>' }, '--tytul'],
    [{ repo: 'bez-ukosnika' }, '--repo'],
    [{ wlasciciel: 'acme' }, '--wlasciciel'],
    [{ email: 'nie-email' }, '--email'],
    [{ email: 'a@b@acme.pl' }, '--email'],
    [{ email: 'security@acme' }, '--email'],
    [{ email: 'security@acme.' }, '--email'],
    [{ email: 'sec urity@acme.pl' }, '--email'],
  ])('odrzuca błędne parametry: %j', (override, flag) => {
    expect(validateOptions({ ...options, ...override }).join('\n')).toContain(flag);
  });

  it('wymaga adresu bezpieczeństwa (--email)', () => {
    const { email, ...bezEmaila } = options;
    expect(email).toBeDefined();
    expect(validateOptions(bezEmaila).join('\n')).toContain('--email');
  });

  it('nie zmienia plików przy błędnych parametrach', async () => {
    const dir = copyOfTemplate();
    await expect(initProject(dir, { ...options, nazwa: 'ZŁA' })).rejects.toThrow('--nazwa');
    expect(JSON.parse(read(dir, 'package.json')).name).toBe('claude-project-template');
  });
});
