// Guardrail for the Playwright suite: locate by data-testid only (see CLAUDE.md).
// `no-raw-locators` catches .locator(); the restricted-syntax rule catches every other getBy*.
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

export default tseslint.config({
  files: ['tests/e2e/**/*.ts'],
  extends: [tseslint.configs.base, playwright.configs['flat/recommended']],
  rules: {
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
});
