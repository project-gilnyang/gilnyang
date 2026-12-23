import js from '@eslint/js';
import eslintReact from '@eslint-react/eslint-plugin';
import nextPlugin from '@next/eslint-plugin-next';
import prettier from 'eslint-config-prettier/flat';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

const jsFiles = ['**/*.{js,jsx,cjs,mjs}'];
const tsFiles = ['**/*.{ts,tsx}'];
const reactSourceFiles = [
  'apps/web/src/**/*.{js,jsx,ts,tsx}',
  'apps/admin/src/**/*.{js,jsx,ts,tsx}',
  'packages/ui/src/**/*.{js,jsx,ts,tsx}',
  'packages/map/src/**/*.{js,jsx,ts,tsx}',
  'packages/cat-card/src/**/*.{js,jsx,ts,tsx}',
];
const reactComponentFiles = [
  'apps/web/src/**/*.{jsx,tsx}',
  'apps/admin/src/**/*.{jsx,tsx}',
  'packages/ui/src/**/*.{jsx,tsx}',
  'packages/map/src/**/*.{jsx,tsx}',
  'packages/cat-card/src/**/*.{jsx,tsx}',
];
const nextFiles = ['apps/web/src/**/*.{js,jsx,ts,tsx}', 'apps/admin/src/**/*.{js,jsx,ts,tsx}'];
const nodeFiles = [
  'apps/server/**/*.{js,cjs,mjs,ts,tsx}',
  'apps/*/*.ts',
  'apps/web/src/proxy.ts',
  'apps/admin/src/proxy.ts',
  'packages/api/orval.config.ts',
  'packages/api/src/client/server-fetch.ts',
];
const browserFiles = [
  'packages/api/src/client/axios-instance.ts',
  'packages/api/src/client/refresh-interceptor.ts',
];

export default defineConfig([
  globalIgnores([
    '**/node_modules/**',
    '**/.turbo/**',
    '**/.next/**',
    '**/out/**',
    '**/dist/**',
    '**/build/**',
    '**/coverage/**',
    'apps/*/next-env.d.ts',
    'packages/api/src/generated/**',
    // Prisma 8 생성물(contract emit·스냅샷). 손으로 고치지 않아 검사하지 않아요. migration.ts는 검사해요.
    'apps/server/src/prisma/contract.d.ts',
    'apps/server/src/prisma/contract.json',
    'apps/server/migrations/snapshots/**',
  ]),
  {
    files: jsFiles,
    extends: [js.configs.recommended],
    rules: {
      'no-duplicate-imports': 'error',
      'no-unused-vars': 'error',
    },
  },
  {
    files: tsFiles,
    extends: [...tseslint.configs.recommended],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // 이름이 `_`로 시작하는 매개변수는 안 써도 괜찮아요 (스텁·인터페이스 맞추기용).
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-duplicate-imports': 'error',
      'no-unused-vars': 'off',
    },
  },
  {
    files: reactSourceFiles,
    ignores: ['**/*.css.ts', 'apps/web/src/proxy.ts', 'apps/admin/src/proxy.ts'],
    extends: [reactHooks.configs.flat.recommended],
  },
  {
    files: reactComponentFiles,
    extends: [
      eslintReact.configs['recommended-typescript'],
      eslintReact.configs['disable-conflict-eslint-plugin-react-hooks'],
    ],
    languageOptions: {
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      // Keep the official React Hooks plugin as the single source for these core checks.
      '@eslint-react/exhaustive-deps': 'off',
      '@eslint-react/rules-of-hooks': 'off',
      'react-hooks/exhaustive-deps': 'warn',
      'react-hooks/rules-of-hooks': 'error',
    },
  },
  {
    files: nextFiles,
    plugins: {
      '@next/next': nextPlugin,
    },
    settings: {
      next: {
        // 경로는 실행 위치 기준이에요. 루트 실행은 apps/*, workspace별 `lint`(앱 폴더에서 실행)는 './'로 찾아요.
        rootDir: ['apps/web/', 'apps/admin/', './'],
      },
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
    },
  },
  {
    files: nodeFiles,
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: browserFiles,
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ['apps/web/public/sw.js'],
    languageOptions: {
      globals: globals.serviceworker,
    },
  },
  prettier,
]);
