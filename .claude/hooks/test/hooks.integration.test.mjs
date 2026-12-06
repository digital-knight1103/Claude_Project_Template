import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Uruchamiamy prawdziwe skrypty tak, jak robi to Claude Code: JSON na stdin, wynik na stdout / kod wyjścia.

const hooksDir = fileURLToPath(new URL('..', import.meta.url));
const projectDir = path.resolve(hooksDir, '..', '..');

/**
 * @param {string} script
 * @param {unknown} payload
 */
function runHook(script, payload) {
  const result = spawnSync(process.execPath, [path.join(hooksDir, script)], {
    input: typeof payload === 'string' ? payload : JSON.stringify(payload),
    env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir },
    encoding: 'utf8',
  });
  const output = result.stdout.trim() === '' ? null : JSON.parse(result.stdout);
  return { status: result.status, output, stderr: result.stderr };
}

describe('guard-bash.mjs', () => {
  it('zwraca decyzję deny w formacie Claude Code', () => {
    const { status, output } = runHook('guard-bash.mjs', {
      hook_event_name: 'PreToolUse',
      tool_name: 'Bash',
      tool_input: { command: 'git reset --hard' },
    });

    expect(status).toBe(0);
    expect(output.hookSpecificOutput).toMatchObject({
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
    });
  });

  it('nic nie zwraca dla bezpiecznej komendy', () => {
    const { status, output } = runHook('guard-bash.mjs', {
      tool_name: 'Bash',
      tool_input: { command: 'pnpm test' },
    });

    expect(status).toBe(0);
    expect(output).toBeNull();
  });

  it('blokuje (fail closed), gdy wejście jest nieczytelne', () => {
    const { status } = runHook('guard-bash.mjs', 'to nie jest JSON');
    expect(status).toBe(2);
  });
});

describe('guard-files.mjs', () => {
  it('blokuje zapis sekretu do pliku', () => {
    const secret = ['-----BEGIN ', 'PRIVATE KEY-----'].join('');
    const { output } = runHook('guard-files.mjs', {
      tool_name: 'Write',
      tool_input: { file_path: path.join(projectDir, 'apps/backend/src/key.ts'), content: secret },
    });

    expect(output.hookSpecificOutput.permissionDecision).toBe('deny');
  });

  it('blokuje odczyt .env', () => {
    const { output } = runHook('guard-files.mjs', {
      tool_name: 'Read',
      tool_input: { file_path: path.join(projectDir, '.env') },
    });

    expect(output.hookSpecificOutput.permissionDecision).toBe('deny');
  });

  it('pyta człowieka przy zmianie workflow CI', () => {
    const { output } = runHook('guard-files.mjs', {
      tool_name: 'Edit',
      tool_input: {
        file_path: path.join(projectDir, '.github/workflows/ci.yml'),
        old_string: 'a',
        new_string: 'b',
      },
    });

    expect(output.hookSpecificOutput.permissionDecision).toBe('ask');
  });
});

describe('format-file.mjs', () => {
  it('formatuje zapisany plik zgodnie z konfiguracją Prettiera projektu', () => {
    const dir = mkdtempSync(path.join(projectDir, '.tmp-hook-'));
    const file = path.join(dir, 'example.ts');
    writeFileSync(file, 'const   x = {a:1,b:"tekst"}\n');

    try {
      const { status } = runHook('format-file.mjs', {
        tool_name: 'Write',
        tool_input: { file_path: file },
      });

      expect(status).toBe(0);
      expect(readFileSync(file, 'utf8')).toBe("const x = { a: 1, b: 'tekst' };\n");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
