// Guardrail for the Playwright suite: locate by data-testid only (see CLAUDE.md).
// `no-raw-locators` catches .locator(); the restricted-syntax rule catches every other getBy*.
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    files: ['server/**/*.ts', 'tests/e2e/**/*.ts'],
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }]
    }
  },
  {
    files: ['server/**/*.ts', 'tests/e2e/**/*.ts'],
    ignores: ['server/scripts/*.ts'],
    rules: {
      "no-console": "error"
    }
  },
  {
    files: ['tests/e2e/**/*.ts'],
    extends: [tseslint.configs.base, playwright.configs['flat/recommended']],

    // Type info for the e2e files: needed so the rule knows booking.book() returns a Promise
    languageOptions: {
      parserOptions: {
        projectService: true,                   // nearest tsconfig per file; lints the text it is given (stdin = staged content), not the disk copy
        tsconfigRootDir: import.meta.dirname,   // resolve that path from this file's folder
      },
    },

    rules: {
      '@typescript-eslint/no-floating-promises': 'error',   // a Promise must be awaited (or handled)
      'playwright/no-raw-locators': 'error',
      'playwright/no-element-handle': 'error',
      'playwright/no-wait-for-timeout': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.property.name=/^getBy(?!TestId$)/]',
          message: 'Locate by data-testid only: use getByTestId(...).',
        },
      ],
    },
  },
  {
    files: ['tests/e2e/pages/*.ts'],
    extends: [tseslint.configs.base],

    // Type info for the e2e files: needed so the rule knows booking.book() returns a Promise
    languageOptions: {
      parserOptions: {
        projectService: true,                   // nearest tsconfig per file; lints the text it is given (stdin = staged content), not the disk copy
        tsconfigRootDir: import.meta.dirname,   // resolve that path from this file's folder
      },
    },

    rules: {
      // Core ESLint rule: ban importing specific names from a module
      'no-restricted-imports': ['error', {
        paths: [{
          name: '@playwright/test', // the module being imported from
          importNames: [ 'expect' ],
          message: 'Page objects hold locators; put expect() in the spec (see CLAUDE.md).',
        }],
      }],
    },
  },
  {
    files: ['tests/e2e/tests/*.ts'],
    ignores: ['tests/e2e/tests/api/*.ts'], // skips api tests
    extends: [tseslint.configs.base],

    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },

    rules: {
      'no-restricted-imports': ['error', {
        paths: [{
          name: '@playwright/test',
          importNames: [ 'test', 'expect' ],
          message: 'fixtures extending base `test` from `@playwright/test`; import `test` AND `expect` from `fixtures` (see write-e2e-spec/SKILL.md).',
        }],
      }],
    },
  },
  {
    // Which files this block applies to: the backend code
    files: ['server/**/*.ts'],

    // Registers the TypeScript parser and the @typescript-eslint rules (same as your e2e block)
    extends: [tseslint.configs.base],

    // Gives ESLint type information. Some rules need to know that
    // svc.send is a *method*, which only the TypeScript compiler knows.
    languageOptions: {
      parserOptions: {
        projectService: true,                   // nearest tsconfig per file; lints the text it is given (stdin = staged content), not the disk copy
        tsconfigRootDir: import.meta.dirname,   // resolve that path from this file's folder
      },
    },

    rules: {
      '@typescript-eslint/unbound-method': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],          // core ESLint: === everywhere, except x == null on purpose
      '@typescript-eslint/prefer-nullish-coalescing': 'error',  // type-aware: flags || when the left side can be null/undefined
    },
  },
);
