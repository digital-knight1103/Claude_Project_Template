import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkFileAccess, isMigrationFile, toProjectPath } from '../lib/file-rules.mjs';

const root = path.resolve('/repo');

describe('ścieżki względem projektu', () => {
  it('zamienia ścieżkę absolutną na względną', () => {
    expect(toProjectPath('/repo/apps/backend/src/app.ts', root)).toBe('apps/backend/src/app.ts');
  });

  it('zostawia absolutną ścieżkę dla plików poza projektem', () => {
    expect(toProjectPath('/home/dev/.ssh/id_rsa', root)).toBe('/home/dev/.ssh/id_rsa');
  });
});

describe('odczyt', () => {
  it.each(['.env', 'apps/backend/.env.local', '.env.production', 'certs/server.pem', 'tls.key'])(
    'blokuje plik z sekretami: %s',
    (file) => {
      expect(checkFileAccess('read', file).decision).toBe('deny');
    },
  );

  it.each([
    '/home/dev/.ssh/id_ed25519',
    '/home/dev/.azure/msal_token_cache.json',
    'secrets/db.txt',
  ])('blokuje poświadczenia: %s', (file) => {
    expect(checkFileAccess('read', file).decision).toBe('deny');
  });

  it.each([
    '.env.example',
    'apps/backend/src/config.ts',
    '.claude/settings.json',
    'pnpm-lock.yaml',
  ])('pozwala czytać: %s', (file) => {
    expect(checkFileAccess('read', file).decision).toBe('none');
  });
});

describe('zapis', () => {
  it.each([
    '.claude/settings.json',
    '.claude/hooks/guard-bash.mjs',
    'pnpm-lock.yaml',
    'apps/backend/drizzle/meta/_journal.json',
    '.env',
  ])('blokuje: %s', (file) => {
    expect(checkFileAccess('write', file).decision).toBe('deny');
  });

  it('blokuje zmianę migracji, która jest już w repozytorium', () => {
    const file = 'apps/backend/drizzle/0000_init.sql';
    expect(isMigrationFile(file)).toBe(true);
    expect(checkFileAccess('write', file, { isTrackedMigration: true }).decision).toBe('deny');
  });

  it('pozwala edytować nową, jeszcze niezacommitowaną migrację', () => {
    const file = 'apps/backend/drizzle/0003_backfill.sql';
    expect(checkFileAccess('write', file, { isTrackedMigration: false }).decision).toBe('none');
  });

  it.each([
    '.github/workflows/ci.yml',
    '.github/CODEOWNERS',
    'infra/main.bicep',
    'AGENTS.md',
    '.claude/rules/security.md',
    '.claude/skills/db-migration/SKILL.md',
    'pnpm-workspace.yaml',
    'apps/frontend/package.json',
    'Dockerfile',
  ])('wymaga zgody człowieka: %s', (file) => {
    expect(checkFileAccess('write', file).decision).toBe('ask');
  });

  it.each([
    'apps/backend/src/features/notes/service.ts',
    'packages/shared/src/notes.ts',
    'README.md',
  ])('pozwala na zwykły kod: %s', (file) => {
    expect(checkFileAccess('write', file).decision).toBe('none');
  });
});
