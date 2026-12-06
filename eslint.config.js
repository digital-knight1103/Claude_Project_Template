// Jedna konfiguracja ESLint dla całego monorepo. Reguły „type-aware” łapią błędy,
// których nie widać w samym TypeScripcie (niezawołane Promise, any, niebezpieczne operacje).
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import security from 'eslint-plugin-security';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/dist/**', '**/coverage/**', '**/drizzle/meta/**', 'pnpm-lock.yaml']),

  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  security.configs.recommended,

  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['eslint.config.js'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      // Twarde zasady jakości — nie wyłączamy ich komentarzami bez uzasadnienia w PR.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' },
      ],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-console': ['error', { allow: ['info', 'warn', 'error'] }],
      eqeqeq: ['error', 'always'],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      // Zbyt wiele fałszywych alarmów przy zwykłym dostępie do obiektów po kluczu.
      'security/detect-object-injection': 'off',
      // Fastify wymaga funkcji async dla pluginów i handlerów, nawet bez `await` w środku.
      '@typescript-eslint/require-await': 'off',
    },
  },

  {
    files: ['apps/frontend/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['error', { allowConstantExport: true }],
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'Zakaz dangerouslySetInnerHTML (XSS). Jeśli naprawdę trzeba — DOMPurify + ADR.',
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@fluentui/react', '@fluentui/react/*'],
              message: 'Używamy Fluent UI v9: @fluentui/react-components.',
            },
          ],
        },
      ],
    },
  },

  {
    files: ['apps/frontend/src/api/ApiClientContext.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },

  {
    files: ['apps/backend/**/*.ts', '**/*.mjs', '*.js', '**/*.config.ts'],
    languageOptions: { globals: globals.node },
  },

  {
    files: ['**/test/**', '**/*.test.{ts,tsx,mjs}'],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      'security/detect-non-literal-fs-filename': 'off',
    },
  },

  {
    // Hooki: wejście ograniczone długością (bash-rules, secrets), timeout 10 s i `onFailure: block`
    // w .claude/settings.json — heurystyka ReDoS daje tu fałszywe alarmy dla wzorców komend.
    files: ['.claude/hooks/lib/*.mjs'],
    rules: { 'security/detect-unsafe-regex': 'off' },
  },

  {
    // Sam plik konfiguracji importuje pluginy bez typów.
    files: ['eslint.config.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  prettier,
);
