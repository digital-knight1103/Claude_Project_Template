#!/usr/bin/env node
// PreToolUse (Read|Edit|Write|MultiEdit|NotebookEdit):
//  1. blokuje dostęp do plików z sekretami i zmiany konfiguracji bezpieczeństwa,
//  2. wymusza zgodę człowieka na zmiany CI/CD, infrastruktury i zasad,
//  3. nie pozwala zapisać sekretu do pliku (skan treści przed zapisem).
import { execFileSync } from 'node:child_process';
import { checkFileAccess, isMigrationFile, toProjectPath } from './lib/file-rules.mjs';
import { readHookInput, projectDir, respond } from './lib/io.mjs';
import { findSecrets } from './lib/secrets.mjs';

const input = await readHookInput();
const tool = typeof input['tool_name'] === 'string' ? input['tool_name'] : '';
const toolInput = /** @type {Record<string, unknown>} */ (input['tool_input'] ?? {});
const rawPath = toolInput['file_path'] ?? toolInput['notebook_path'];

if (typeof rawPath === 'string') {
  const root = projectDir();
  const projectPath = toProjectPath(rawPath, root);
  const access = tool === 'Read' ? 'read' : 'write';

  let isTrackedMigration = false;
  if (access === 'write' && isMigrationFile(projectPath)) {
    try {
      execFileSync('git', ['ls-files', '--error-unmatch', projectPath], {
        cwd: root,
        stdio: 'ignore',
      });
      isTrackedMigration = true;
    } catch {
      isTrackedMigration = false; // nowa migracja (np. `drizzle-kit generate --custom`) — można edytować
    }
  }

  const verdict = checkFileAccess(access, projectPath, { isTrackedMigration });
  if (verdict.decision === 'deny') respond('deny', verdict.reason ?? 'reguła bezpieczeństwa');

  if (access === 'write') {
    /** @type {unknown[]} */
    const edits = Array.isArray(toolInput['edits']) ? toolInput['edits'] : [];
    const written = [
      toolInput['content'],
      toolInput['new_string'],
      toolInput['new_source'],
      ...edits.map((edit) =>
        edit !== null && typeof edit === 'object' && 'new_string' in edit
          ? edit.new_string
          : undefined,
      ),
    ]
      .filter((value) => typeof value === 'string')
      .join('\n');

    const secrets = findSecrets(written);
    if (secrets.length > 0) {
      const names = [...new Set(secrets.map((s) => s.name))].join(', ');
      respond(
        'deny',
        `Treść wygląda na sekret (${names}). Sekrety trzymamy w Azure Key Vault, a w kodzie tylko nazwy zmiennych środowiskowych.`,
      );
    }
  }

  if (verdict.decision === 'ask') respond('ask', verdict.reason ?? 'zmiana wrażliwego pliku');
}
