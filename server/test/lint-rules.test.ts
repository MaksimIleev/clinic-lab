import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { describe, expect, test } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const eslint = new ESLint({ cwd: root });

// Typed linting (parserOptions.project) only parses files its tsconfig includes, so a made-up
// path such as Tmp.ts gives a parsing error. Lint the snippet as the text of a real page object.
async function lint(code: string, filePath = 'tests/e2e/pages/HomePage.ts') {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages;
}
const ruleIds = async (code: string, filePath?: string) => (await lint(code, filePath)).map((m) => m.ruleId);

const header = "import type { Page } from '@playwright/test';\n";
const wrap = (expr: string) => `${header}export const l = (page: Page) => ${expr};\n`;

describe('tests/e2e lint guardrail', () => {
  test('flags a CSS page.locator', async () => {
    expect(await ruleIds(wrap("page.locator('.btn')"))).toContain('playwright/no-raw-locators');
  });

  test('flags a locator chained onto getByTestId', async () => {
    expect(await ruleIds(wrap("page.getByTestId('a').locator('b')"))).toContain('playwright/no-raw-locators');
  });

  test('flags page.$ element handles as an error', async () => {
    const messages = await lint(wrap("page.$('a')"));
    expect(messages.find((m) => m.ruleId === 'playwright/no-element-handle')?.severity).toBe(2);
  });

  test('flags waitForTimeout as an error', async () => {
    const messages = await lint(`${header}export const l = (page: Page) => page.waitForTimeout(100);\n`);
    expect(messages.find((m) => m.ruleId === 'playwright/no-wait-for-timeout')?.severity).toBe(2);
  });

  test.each([
    "getByRole('button')",
    "getByText('x')",
    "getByLabel('x')",
    "getByPlaceholder('x')",
    "getByAltText('x')",
    "getByTitle('x')",
  ])('flags %s (only getByTestId is allowed)', async (call) => {
    expect(await ruleIds(wrap(`page.${call}`))).toContain('no-restricted-syntax');
  });

  test('allows getByTestId with a string, a template literal and a regex', async () => {
    for (const arg of ["'a'", '`a-${1}`', '/^a-/']) {
      expect(await ruleIds(wrap(`page.getByTestId(${arg})`))).toEqual([]);
    }
  });

  test('does not lint files outside tests/e2e', async () => {
    expect(await ruleIds(wrap("page.locator('.btn')"), 'server/src/x.ts')).not.toContain('playwright/no-raw-locators');
  });

  test('the existing suite lints clean', async () => {
    const results = await eslint.lintFiles(['tests/e2e']);
    expect(results.reduce((n, r) => n + r.errorCount + r.warningCount, 0)).toBe(0);
  });
});
