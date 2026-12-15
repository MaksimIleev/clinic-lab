import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const bad = "import type { Page } from '@playwright/test';\nexport const l = (page: Page) => page.locator('.btn');\n";
const clean = "import type { Page } from '@playwright/test';\nexport const l = (page: Page) => page.getByTestId('x');\n";

let repo: string;

const git = (...args: string[]) => {
  const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8' });
  return { status: r.status, output: `${r.stdout}${r.stderr}` };
};
const write = (path: string, content: string) => {
  mkdirSync(join(repo, path, '..'), { recursive: true });
  writeFileSync(join(repo, path), content);
};
const commit = () => git('commit', '-m', 'test');

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'hook-'));
  git('init', '-q');
  git('config', 'user.name', 't');
  git('config', 'user.email', 't@example.com');
  // The e2e lint block uses type info (parserOptions.project), so the temp repo needs the tsconfigs too.
  mkdirSync(join(repo, 'tests/e2e'), { recursive: true });
  for (const f of ['eslint.config.js', 'package.json', 'tsconfig.json', 'tests/e2e/tsconfig.json']) copyFileSync(join(root, f), join(repo, f));
  symlinkSync(join(root, 'node_modules'), join(repo, 'node_modules'));
  git('config', 'core.hooksPath', join(root, '.githooks'));
  write('.gitignore', 'node_modules\n');
  git('add', '-A');
  git('commit', '-q', '--no-verify', '-m', 'init');
});
afterEach(() => rmSync(repo, { recursive: true, force: true }));

describe('pre-commit hook', () => {
  test('blocks a commit that stages page.locator(".btn")', () => {
    write('tests/e2e/pages/Bad.ts', bad);
    git('add', '-A');
    const r = commit();
    expect(r.status).not.toBe(0);
    expect(r.output).toContain('playwright/no-raw-locators');
  }, 30_000);

  test('allows a commit of a clean page object', () => {
    write('tests/e2e/pages/Good.ts', clean);
    git('add', '-A');
    expect(commit().status).toBe(0);
  }, 30_000);

  test('blocks when the violation is staged and the working tree was then fixed', () => {
    write('tests/e2e/pages/Bad.ts', bad);
    git('add', '-A');
    write('tests/e2e/pages/Bad.ts', clean);
    expect(commit().status).not.toBe(0);
  }, 30_000);

  test('handles a staged file name with a space', () => {
    write('tests/e2e/pages/My Page.ts', bad);
    git('add', '-A');
    const r = commit();
    expect(r.status).not.toBe(0);
    expect(r.output).toContain('no-raw-locators');
  }, 30_000);

  test('blocks a rename that also introduces a violation', () => {
    const padding = Array.from({ length: 8 }, (_, i) => `export const p${i} = ${i};\n`).join('');
    write('tests/e2e/pages/A.ts', clean + padding);
    git('add', '-A');
    git('commit', '-q', '--no-verify', '-m', 'add A');
    git('mv', 'tests/e2e/pages/A.ts', 'tests/e2e/pages/B.ts');
    write('tests/e2e/pages/B.ts', bad + padding);
    git('add', '-A');
    const r = commit();
    expect(r.status).not.toBe(0);
    expect(r.output).toContain('playwright/no-raw-locators');
  }, 30_000);

  test('ignores commits with no tests/e2e TypeScript file', () => {
    write('README.md', '# hi\n');
    git('add', '-A');
    const r = commit();
    expect(r.status).toBe(0);
    expect(r.output).not.toContain('eslint');
  }, 30_000);
});
