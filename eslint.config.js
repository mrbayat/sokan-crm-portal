import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'dev-dist', 'public/mockServiceWorker.js']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/features/*',
                '@features/*',
                '@/app/*',
                '@app/*',
                '../features/*',
                '../app/*',
                '../../features/*',
                '../../app/*',
              ],
              message: 'Shared modules must remain domain-agnostic and cannot import from features/ or app/.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/shared/stores/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@tanstack/react-query',
              message:
                'Shared UI stores must not import TanStack Query; keep server state outside Zustand.',
            },
          ],
          patterns: [
            {
              group: [
                '@/features',
                '@/features/*',
                '@features/*',
                '../features/*',
                '../../features/*',
                '@/app/*',
                '@app/*',
                '../app/*',
                '../../app/*',
              ],
              message:
                'Shared UI stores must remain domain-agnostic and cannot import from features/ or app/.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/features/*/*',
                '!@/features/*/index',
                '@features/*/*',
                '!@features/*/index',
                '../../features/*/*',
                '../../../features/*/*',
              ],
              message: 'Cross-feature imports must go exclusively through @/features/<feature> (index.ts).',
            },
          ],
        },
      ],
    },
  },
  eslintConfigPrettier,
]);
