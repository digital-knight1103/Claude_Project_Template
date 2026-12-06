import { defineConfig } from 'vitest/config';

// Jedno polecenie `pnpm test` uruchamia wszystkie projekty testowe w repo,
// łącznie z testami hooków bezpieczeństwa Claude Code.
export default defineConfig({
  test: {
    projects: [
      'apps/*',
      'packages/*',
      {
        test: {
          name: 'scripts',
          environment: 'node',
          include: ['scripts/test/**/*.test.mjs'],
        },
      },
      {
        test: {
          name: 'claude-hooks',
          environment: 'node',
          include: ['.claude/hooks/test/**/*.test.mjs'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['apps/*/src/**', 'packages/*/src/**', '.claude/hooks/lib/**', 'scripts/*.mjs'],
      exclude: ['**/*.test.*', '**/main.tsx', '**/server.ts', '**/migrate.ts'],
      reporter: ['text-summary', 'lcov'],
    },
  },
});
