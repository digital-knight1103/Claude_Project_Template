// Reguły dla narzędzi plikowych Claude Code (Read, Edit, Write, MultiEdit, NotebookEdit).
// Druga linia obrony po regułach `deny` w .claude/settings.json — tu mamy pełne wyrażenia regularne
// i wyjątki, których składnia ustawień nie obsługuje (np. `.env.example` jest dozwolony).

import path from 'node:path';

/** @typedef {{ decision: 'deny' | 'ask' | 'none', reason?: string }} Verdict */

const READ_WRITE_DENY = [
  {
    test: (/** @type {string} */ p) => /(^|\/)\.env(\.(?!example$)[^/]+)?$/.test(p),
    reason: 'Pliki .env zawierają sekrety. Wzór konfiguracji jest w .env.example.',
  },
  {
    test: (/** @type {string} */ p) => /\.(pem|key|pfx|p12|jks|keystore)$/i.test(p),
    reason: 'Klucze i certyfikaty są poza zasięgiem Claude Code.',
  },
  {
    test: (/** @type {string} */ p) => /(^|\/)id_(rsa|ed25519|ecdsa)[^/]*$/.test(p),
    reason: 'Klucze SSH są poza zasięgiem Claude Code.',
  },
  {
    test: (/** @type {string} */ p) => /(^|\/)\.(ssh|azure|aws|gnupg|kube|docker)\//.test(p),
    reason: 'Katalogi z poświadczeniami są poza zasięgiem Claude Code.',
  },
  {
    test: (/** @type {string} */ p) => /(^|\/)secrets\//.test(p),
    reason: 'Katalog secrets/ jest poza zasięgiem Claude Code.',
  },
];

const WRITE_DENY = [
  {
    test: (/** @type {string} */ p) =>
      p === '.claude/settings.json' || p.startsWith('.claude/hooks/'),
    reason:
      'Konfigurację bezpieczeństwa Claude Code (settings.json, hooki) zmienia tylko człowiek, przez PR z review.',
  },
  {
    test: (/** @type {string} */ p) =>
      /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$/.test(p),
    reason: 'Lockfile generuje `pnpm install` — nigdy nie edytuj go ręcznie.',
  },
  {
    test: (/** @type {string} */ p) => p.startsWith('apps/backend/drizzle/meta/'),
    reason: 'Metadane migracji generuje `pnpm db:generate`.',
  },
];

const WRITE_ASK = [
  { prefix: '.github/', reason: 'Zmiana CI/CD lub zasad repozytorium (CODEOWNERS).' },
  { prefix: 'infra/', reason: 'Zmiana infrastruktury Azure.' },
  { prefix: '.claude/', reason: 'Zmiana zasad, skilli lub agentów Claude Code.' },
  { exact: 'AGENTS.md', reason: 'Zmiana twardych zasad dla AI.' },
  { exact: 'CLAUDE.md', reason: 'Zmiana instrukcji dla Claude Code.' },
  { exact: 'pnpm-workspace.yaml', reason: 'Zmiana ustawień bezpieczeństwa łańcucha dostaw.' },
  {
    suffix: 'package.json',
    reason: 'Zmiana zależności lub skryptów. Zależności dodawaj przez /add-dependency.',
  },
  { suffix: 'Dockerfile', reason: 'Zmiana obrazu produkcyjnego.' },
];

/**
 * Ścieżka względem katalogu projektu, z ukośnikami `/`. Poza projektem — ścieżka absolutna.
 * @param {string} filePath
 * @param {string} projectDir
 */
export function toProjectPath(filePath, projectDir) {
  const absolute = path.resolve(projectDir, filePath);
  const relative = path.relative(projectDir, absolute);
  const outside = relative.startsWith('..') || path.isAbsolute(relative);
  return (outside ? absolute : relative).split(path.sep).join('/');
}

/**
 * @param {'read' | 'write'} access
 * @param {string} projectPath wynik toProjectPath
 * @param {{ isTrackedMigration?: boolean }} [context]
 * @returns {Verdict}
 */
export function checkFileAccess(access, projectPath, context = {}) {
  for (const rule of READ_WRITE_DENY) {
    if (rule.test(projectPath)) return { decision: 'deny', reason: rule.reason };
  }
  if (access === 'read') return { decision: 'none' };

  for (const rule of WRITE_DENY) {
    if (rule.test(projectPath)) return { decision: 'deny', reason: rule.reason };
  }
  if (context.isTrackedMigration === true) {
    return {
      decision: 'deny',
      reason:
        'Ta migracja jest już w repozytorium i mogła zostać zastosowana na produkcji. Nie zmieniaj jej — utwórz nową migrację.',
    };
  }
  for (const rule of WRITE_ASK) {
    const matches =
      (rule.prefix !== undefined && projectPath.startsWith(rule.prefix)) ||
      (rule.exact !== undefined && projectPath === rule.exact) ||
      (rule.suffix !== undefined && projectPath.endsWith(rule.suffix));
    if (matches) return { decision: 'ask', reason: rule.reason };
  }
  return { decision: 'none' };
}

/** @param {string} projectPath */
export const isMigrationFile = (projectPath) =>
  /^apps\/backend\/drizzle\/[^/]+\.sql$/.test(projectPath);
