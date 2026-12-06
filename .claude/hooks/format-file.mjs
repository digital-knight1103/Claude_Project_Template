#!/usr/bin/env node
// PostToolUse (Edit|Write|MultiEdit): formatuje zapisany plik Prettierem z konfiguracji projektu.
// Dzięki temu kod od Claude jest od razu w tym samym stylu co kod zespołu — zero konfliktów o spacje.
// Nie blokuje pracy: gdy formatowanie się nie uda, Claude dostaje tylko informację.
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { projectDir, readHookInput } from './lib/io.mjs';

const input = await readHookInput();
const toolInput = /** @type {{ file_path?: unknown }} */ (input['tool_input'] ?? {});
const root = projectDir();

if (typeof toolInput.file_path === 'string') {
  const file = path.resolve(root, toolInput.file_path);
  const inside = !path.relative(root, file).startsWith('..');

  if (inside) {
    try {
      const require = createRequire(path.join(root, 'package.json'));
      // require.resolve wskazuje wejście CommonJS — jego eksporty są w `default`.
      // Import dynamiczny z katalogu projektu nie ma typów w czasie analizy — rzutujemy jawnie.
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const loaded =
        /** @type {{ default?: typeof import('prettier') } & typeof import('prettier')} */ (
          await import(pathToFileURL(require.resolve('prettier')).href)
        );
      const prettier = loaded.default ?? loaded;
      const info = await prettier.getFileInfo(file, {
        ignorePath: path.join(root, '.prettierignore'),
      });

      if (!info.ignored && info.inferredParser !== null) {
        // Ścieżka sprawdzona wyżej: plik leży wewnątrz projektu.
        // eslint-disable-next-line security/detect-non-literal-fs-filename
        const source = await readFile(file, 'utf8');
        const options = (await prettier.resolveConfig(file)) ?? {};
        const formatted = await prettier.format(source, { ...options, filepath: file });
        // eslint-disable-next-line security/detect-non-literal-fs-filename
        if (formatted !== source) await writeFile(file, formatted, 'utf8');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message.split('\n')[0] : String(error);
      process.stdout.write(
        JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PostToolUse',
            additionalContext: `Prettier nie sformatował ${path.basename(file)}: ${message}. Sprawdź składnię pliku.`,
          },
        }),
      );
    }
  }
}
