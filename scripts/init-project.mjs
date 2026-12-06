#!/usr/bin/env node
// Ustawia tożsamość nowego projektu utworzonego z szablonu — we wszystkich miejscach naraz.
//
//   pnpm init:project --nazwa wnioski --tytul "Wnioski urlopowe" \
//     --repo twoja-firma/wnioski --wlasciciel @twoja-firma/zespol-wnioski --email security@twoja-firma.pl
//
// Można uruchomić ponownie (np. po zmianie nazwy) — skrypt podmienia aktualne wartości, nie szuka placeholderów.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const TEMPLATE_URL = 'https://github.com/digital-knight1103/Claude_Project_Template';

/**
 * @typedef {{ nazwa: string, tytul: string, repo: string, wlasciciel: string, email?: string | undefined }} ProjectOptions
 */

/** Szerokość kolumny ścieżek w CODEOWNERS (wyrównanie jak w szablonie). */
const CODEOWNERS_PATH_WIDTH = 26;

/**
 * Prosta walidacja adresu e-mail bez wyrażeń regularnych (brak ryzyka ReDoS):
 * jedna małpa, niepusta część lokalna, domena z kropką, bez spacji i backticków.
 * @param {string} value
 */
function isEmail(value) {
  if (value.length > 254 || /[\s`]/.test(value)) return false;
  const at = value.indexOf('@');
  if (at < 1 || at !== value.lastIndexOf('@')) return false;
  const domain = value.slice(at + 1);
  const dot = domain.lastIndexOf('.');
  return dot > 0 && dot < domain.length - 1;
}

/**
 * @param {Partial<ProjectOptions>} options
 * @returns {string[]} lista błędów (pusta = poprawne)
 */
export function validateOptions(options) {
  const errors = [];
  if (options.nazwa === undefined || !/^[a-z][a-z0-9]{1,11}$/.test(options.nazwa)) {
    errors.push('--nazwa: 2–12 znaków, małe litery i cyfry, zaczyna się od litery (np. wnioski)');
  }
  if (options.tytul === undefined || !/^[^<>&"'\\]{1,60}$/.test(options.tytul)) {
    errors.push('--tytul: 1–60 znaków, bez < > & " \' \\ (np. "Wnioski urlopowe")');
  }
  if (options.repo === undefined || !/^[\w.-]+\/[\w.-]+$/.test(options.repo)) {
    errors.push('--repo: organizacja/repozytorium na GitHubie (np. twoja-firma/wnioski)');
  }
  const owner = options.wlasciciel ?? '';
  if (!/^@[\w.-]+$/.test(owner) && !/^@[\w.-]+\/[\w.-]+$/.test(owner)) {
    errors.push('--wlasciciel: @login albo @organizacja/zespol (np. @twoja-firma/zespol-wnioski)');
  }
  if (options.email !== undefined && !isEmail(options.email)) {
    errors.push('--email: adres zespołu bezpieczeństwa (np. security@twoja-firma.pl)');
  }
  return errors;
}

/**
 * Każda zmiana: plik + funkcja przekształcająca jego treść.
 * @param {ProjectOptions} o
 * @returns {{ file: string, apply: (text: string) => string }[]}
 */
function changes(o) {
  /** @param {string} text */
  const codeowners = (text) =>
    text
      .split('\n')
      .map((line) =>
        line.startsWith('#') || line.trim() === ''
          ? line
          : `${(line.trim().split(/\s+/, 1)[0] ?? '').padEnd(CODEOWNERS_PATH_WIDTH)}${o.wlasciciel}`,
      )
      .join('\n');

  /** Tytuł README + jedna linia o pochodzeniu z szablonu (bez duplikatu przy ponownym uruchomieniu). */
  const readmeTitle = (/** @type {string} */ text) => {
    const lines = text.split('\n');
    const i = lines.findIndex((line) => line.startsWith('# '));
    if (i === -1) return text;
    const hasNote = lines.at(i + 2)?.startsWith('> Projekt utworzony z szablonu') === true;
    const note = `> Projekt utworzony z szablonu [Claude_Project_Template](${TEMPLATE_URL}).`;
    lines.splice(i, hasNote ? 3 : 1, `# ${o.tytul}`, '', note);
    return lines.join('\n');
  };

  const list = [
    {
      file: 'package.json',
      apply: (/** @type {string} */ t) => t.replace(/"name": "[^"]*"/, `"name": "${o.nazwa}"`),
    },
    {
      file: 'apps/frontend/index.html',
      apply: (/** @type {string} */ t) =>
        t.replace(/<title>.*<\/title>/, `<title>${o.tytul}</title>`),
    },
    {
      file: 'apps/frontend/src/app/appInfo.ts',
      apply: (/** @type {string} */ t) =>
        t.replace(/export const APP_TITLE = '.*';/, `export const APP_TITLE = '${o.tytul}';`),
    },
    ...['staging', 'production'].map((env) => ({
      file: `infra/main.${env}.bicepparam`,
      apply: (/** @type {string} */ t) =>
        t
          .replace(/^param appName = '[^']*'/m, `param appName = '${o.nazwa}'`)
          .replace(/^param githubRepository = '[^']*'/m, `param githubRepository = '${o.repo}'`),
    })),
    { file: '.github/CODEOWNERS', apply: codeowners },
    {
      file: '.github/ISSUE_TEMPLATE/config.yml',
      apply: (/** @type {string} */ t) =>
        t.replace(/github\.com\/[\w.-]+\/[\w.-]+\/security/, `github.com/${o.repo}/security`),
    },
    { file: 'README.md', apply: readmeTitle },
  ];

  if (o.email !== undefined) {
    const email = o.email;
    list.push({
      file: 'SECURITY.md',
      apply: (/** @type {string} */ t) =>
        t.replace(/(zespołu bezpieczeństwa: )`[^`]+`[^\n]*/, `$1\`${email}\`.`),
    });
  }
  return list;
}

/**
 * @param {string} root katalog główny projektu
 * @param {ProjectOptions} options
 * @returns {Promise<string[]>} zmienione pliki
 */
export async function initProject(root, options) {
  const errors = validateOptions(options);
  if (errors.length > 0) throw new Error(errors.join('\n'));

  const changed = [];
  for (const { file, apply } of changes(options)) {
    const target = path.join(root, file);
    // Ścieżki są stałe (lista wyżej), nie pochodzą od użytkownika.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const before = await readFile(target, 'utf8');
    const after = apply(before);
    if (after !== before) {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await writeFile(target, after, 'utf8');
      changed.push(file);
    }
  }
  return changed;
}

async function main() {
  const { values } = parseArgs({
    options: {
      nazwa: { type: 'string' },
      tytul: { type: 'string' },
      repo: { type: 'string' },
      wlasciciel: { type: 'string' },
      email: { type: 'string' },
    },
  });
  const errors = validateOptions(values);
  if (errors.length > 0) {
    console.error(`Popraw parametry:\n  ${errors.join('\n  ')}\n`);
    console.error(
      'Przykład: pnpm init:project --nazwa wnioski --tytul "Wnioski urlopowe" --repo twoja-firma/wnioski --wlasciciel @twoja-firma/zespol --email security@twoja-firma.pl',
    );
    process.exit(1);
  }

  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const changed = await initProject(root, /** @type {ProjectOptions} */ (values));
  console.info(`Zmienione pliki (${changed.length}):\n  ${changed.join('\n  ')}`);
  console.info(`
Dalej (szczegóły: docs/INSTRUKCJA.md, „Nowy projekt z szablonu”):
  1. Przejrzyj zmiany (git diff) i zrób commit.
  2. Uzupełnij kontakty w docs/runbooks/incydent.md.
  3. Administrator: scripts/setup-github.sh ${values.repo ?? '<repo>'}
  4. Azure: docs/setup/azure.md`);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
