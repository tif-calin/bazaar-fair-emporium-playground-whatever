import js from '@eslint/js';
import globals from 'globals';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import reactRefreshPlugin from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores(['dist', 'build', '.react-router']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooksPlugin.configs.flat.recommended,
      reactRefreshPlugin.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'max-len': ['warn', { code: 100 }],
      'react-refresh/only-export-components': [
        'warn',
        {
          allowConstantExport: true,
          /* React Router route module exports */
          allowExportNames: [
            'action',
            'clientAction',
            'clientLoader',
            'handle',
            'headers',
            'links',
            'loader',
            'meta',
            'shouldRevalidate',
          ],
        },
      ],
      'react-hooks/exhaustive-deps': 'error',
    },
  },
]);
