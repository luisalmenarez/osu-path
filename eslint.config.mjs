import { existsSync, readdirSync } from 'node:fs';

import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import simpleImportSort from 'eslint-plugin-simple-import-sort';

/*
 * The standard's rules that a tool can check (standard v2.1, sections 4 and 6;
 * CLAUDE.md). None has a list of exceptions: a PR that breaks one fixes the
 * code, never this file. A false positive is turned off on its line, with a
 * comment that says why.
 */

/** The files Next.js takes by their default export. */
const NEXT_DEFAULT_EXPORTS = [
  'src/app/**/{page,layout,route,loading,error,global-error,not-found,template,default,opengraph-image,twitter-image,icon,apple-icon,robots,sitemap,manifest}.{ts,tsx}',
  'src/proxy.ts',
  'src/instrumentation.ts',
];

/** Generated code (Prisma's client): not ours to lint. */
const GENERATED = ['src/generated/**'];

const EFFECT_MESSAGE =
  'An effect lives only in a hook in src/hooks/, with complete dependencies, its cleanup and a comment on what external system it syncs.';
// By the imported name, so `import * as React` for its types is no error.
// React.useEffect is caught by no-restricted-properties.
const EFFECT_IMPORT = {
  selector:
    "ImportDeclaration[source.value='react'] > ImportSpecifier[imported.name=/^use(Layout)?Effect$/]",
  message: EFFECT_MESSAGE,
};
const EFFECT_PROPERTIES = [
  { object: 'React', property: 'useEffect', message: EFFECT_MESSAGE },
  { object: 'React', property: 'useLayoutEffect', message: EFFECT_MESSAGE },
];
/** Only these read process.env, and validate it: the server's env and the browser's. */
const ENV_READERS = ['src/lib/env.ts', 'src/lib/env-public.ts'];
const PROCESS_ENV = {
  object: 'process',
  property: 'env',
  message:
    'Read variables from src/lib/env.ts (server) or src/lib/env-public.ts (browser), where they are validated.',
};
const PARENT_IMPORTS = {
  regex: '^\\.\\./',
  message: 'Import with @/ between modules; a relative import only between sibling files.',
};
const BARREL_MESSAGE = 'No barrel files: import from the module itself.';
const BARREL = [
  { selector: 'ExportAllDeclaration', message: BARREL_MESSAGE },
  { selector: 'ExportNamedDeclaration[source]', message: BARREL_MESSAGE },
];
/**
 * Selectors that apply to every file in src/: colors come from the tokens. no-restricted-syntax is set once
 * per file (a later block replaces it, it doesn't add), so each block below
 * repeats these next to its own.
 */
const PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const COLOR_UTILITIES =
  'bg|text|border|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|placeholder|caret|accent|shadow';
/** A palette color (`bg-red-500`, `text-white`) or an arbitrary one (`bg-[#fff]`, `text-[oklch(…)]`). */
const RAW_COLOR = `(^|[\\s:])(${COLOR_UTILITIES})(-[xytrblse])?-((${PALETTE})-\\d{2,3}|black|white)(?![\\w-])|-\\[(#|rgba?\\(|hsla?\\(|oklch\\(|oklab\\()`;
const RAW_COLOR_MESSAGE =
  'No raw colors in components: use a semantic token from src/app/globals.css (bg-primary, text-muted-foreground…), or add one there.';
const SRC_SYNTAX = [
  { selector: `Literal[value=/${RAW_COLOR}/]`, message: RAW_COLOR_MESSAGE },
  { selector: `TemplateElement[value.raw=/${RAW_COLOR}/]`, message: RAW_COLOR_MESSAGE },
  { selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]', message: RAW_COLOR_MESSAGE },
];

/** The features, each a zone the others can't import from. */
const FEATURES_DIR = new URL('./src/features', import.meta.url);
const FEATURES = existsSync(FEATURES_DIR)
  ? readdirSync(FEATURES_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  : [];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // The full accessibility set: Next's config registers the plugin with a few
  // of its rules, so only the rules are added here.
  {
    files: ['**/*.{jsx,tsx}'],
    rules: jsxA11y.flatConfigs.recommended.rules,
  },
  {
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      // Logs go through the logger (src/lib/logger.ts), which redacts.
      'no-console': 'error',
      'react-hooks/set-state-in-effect': 'error',
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
    },
  },
  // Rules that need the types: a promise is awaited, returned or handled.
  {
    files: ['**/*.{ts,tsx,mts}'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
    },
  },
  // The E2E specs take `test` from the guard, which fails a test on a
  // Content-Security-Policy violation (tests/fixtures/csp-guard.ts).
  {
    files: ['tests/e2e/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              importNames: ['test'],
              message:
                'Import test from tests/fixtures/csp-guard: it fails the test on a Content-Security-Policy violation.',
            },
          ],
        },
      ],
    },
  },
  // Terminal scripts talk to the person running them.
  {
    files: ['scripts/**'],
    rules: { 'no-console': 'off' },
  },
  // Imports with @/ between modules.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: GENERATED,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          // shadcn's CLI writes `import { cn } from "cn"`: ours lives in lib/utils.
          paths: [{ name: 'cn', message: 'Use cn() from @/lib/utils.' }],
          patterns: [PARENT_IMPORTS],
        },
      ],
    },
  },
  // useEffect and useLayoutEffect only inside a hook in src/hooks/.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [...GENERATED, 'src/hooks/**'],
    rules: {
      'no-restricted-syntax': ['error', ...SRC_SYNTAX, EFFECT_IMPORT],
      'no-restricted-properties': ['error', ...EFFECT_PROPERTIES, PROCESS_ENV],
    },
  },
  {
    files: ['src/hooks/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...SRC_SYNTAX],
      'no-restricted-properties': ['error', PROCESS_ENV],
    },
  },
  // The two readers of process.env (same rule as above, without PROCESS_ENV).
  {
    files: ENV_READERS,
    rules: {
      'no-restricted-properties': ['error', ...EFFECT_PROPERTIES],
    },
  },
  // A default export only where Next.js takes one.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [...GENERATED, ...NEXT_DEFAULT_EXPORTS],
    rules: {
      'no-restricted-exports': [
        'error',
        {
          restrictDefaultExports: {
            direct: true,
            named: true,
            defaultFrom: true,
            namedFrom: true,
            namespaceFrom: true,
          },
        },
      ],
    },
  },
  // No barrel files (with the selectors above, which this block would replace).
  {
    files: ['src/**/index.{ts,tsx}'],
    ignores: [...GENERATED, 'src/hooks/**'],
    rules: {
      'no-restricted-syntax': ['error', ...SRC_SYNTAX, EFFECT_IMPORT, ...BARREL],
    },
  },
  {
    files: ['src/hooks/**/index.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...SRC_SYNTAX, ...BARREL],
    },
  },
  // A feature never imports another feature. Its tests may, to set up a case.
  ...(FEATURES.length > 0
    ? [
        {
          files: ['src/features/**/*.{ts,tsx}'],
          ignores: ['src/features/**/*.test.{ts,tsx}'],
          rules: {
            'import/no-restricted-paths': [
              'error',
              {
                zones: FEATURES.map((feature) => ({
                  target: `./src/features/${feature}`,
                  from: './src/features',
                  except: [`./${feature}`],
                  message:
                    'A feature never imports another feature: what they share goes in components/shared, lib or config.',
                })),
              },
            ],
          },
        },
      ]
    : []),
  // Formatting belongs to Prettier: last, so it turns off the rules it owns.
  prettier,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    'next-env.d.ts',
    ...GENERATED,
    // Worktrees of parallel agents: each is a full checkout, with its own .next.
    '.claude/worktrees/**',
  ]),
]);
