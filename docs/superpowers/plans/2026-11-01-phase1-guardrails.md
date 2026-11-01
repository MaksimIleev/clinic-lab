# clinic-lab Phase 1 Guardrails (Session 5) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make "locate by `data-testid` only" a guarantee instead of a request: ESLint with `eslint-plugin-playwright` fails on raw locators under `tests/e2e/`, a pre-commit hook blocks a commit that contains one, and `CLAUDE.md` states the conventions those two enforce.

**Architecture:** A flat `eslint.config.js` applies the plugin's recommended Playwright rules to `tests/e2e/**/*.ts`, turns `playwright/no-raw-locators` and `playwright/no-element-handle` up to `error`, and adds a `no-restricted-syntax` rule that bans every `getBy*` except `getByTestId` (the plugin's rule only catches `.locator()`). A git hook in `.githooks/` lints the *staged content* of staged `tests/e2e` files. Both guardrails are covered by Vitest tests that run the real ESLint API and the real hook, so they cannot silently stop working.

**Tech Stack:** ESLint 10.14, `eslint-plugin-playwright` 2.12.1, `typescript-eslint` 8.72 (parser only), Vitest (already installed), POSIX shell.

**Spec:** AI Learning Roadmap, Phase 1, session `v2-w1-guard` — https://claude.ai/artifact/BMDkDuiavCBz971fSFkZg2. Builds on the suite from `docs/superpowers/plans/2026-11-01-phase1-suite.md` (merged to `main`).

## Global Constraints

- Spec, `v2-w1-guard`: "CLAUDE.md lists stack, commands and conventions; the `no-raw-locators` rule fails lint; a pre-commit hook blocks a commit containing `page.locator('.btn')`; you watched both happen." Why: "Instructions are requests, guardrails are guarantees. Each rule in CLAUDE.md gets something that checks it."
- Spec, `v2-w2-layers` (next session) removes the locator rule from `CLAUDE.md` and expects lint to catch the model. So the locator rule must be **one clearly separable bullet** in `CLAUDE.md`, and lint must work with that bullet gone.
- Spec, `v2-d-ci` (later): CI runs `npm run lint`. The script name `lint` and a non-zero exit on any violation are the contract.
- Fake data only; nothing here touches the database. New tests must not need MySQL.
- Node `>=22 <23`; ESM (`"type": "module"`); do not weaken `tsconfig` or the existing `typecheck` script.
- Pin the three new devDependencies to the exact versions above (`--save-exact`), matching how `@faker-js/faker` is pinned.
- Only `tests/e2e/**/*.ts` is linted. Linting `server/` and `client/` is out of scope (YAGNI).

## Review Focus

1. **Chained raw locator** (`page.getByTestId('a').locator('b')`) → still an error; the rule must not only catch `page.locator`. Test in Task 1.
2. **Non-testid `getBy*`** (`getByRole`, `getByText`, `getByLabel`, `getByPlaceholder`, `getByAltText`, `getByTitle`) → error, because the spec says "enforce `data-testid`", not just "no CSS". `getByTestId` with a string, a template literal or a regex stays legal (the page objects already use all three). Test in Task 1.
3. **Violation staged, then fixed only in the working tree** (`git add`, then edit the file clean, then commit) → the hook must still block, because it lints what will be committed, not what is on disk. Test in Task 2.
4. **Staged file name with a space** → hook handles it without word-splitting. Test in Task 2.
5. **Commit that touches no `tests/e2e` TypeScript file** (README only) → hook exits 0 and does not start ESLint. Test in Task 2.

---

## File Structure

```
eslint.config.js                  # flat config, tests/e2e only                 (Task 1)
server/test/lint-rules.test.ts    # ESLint API tests of the config              (Task 1)
.githooks/pre-commit              # executable shell hook                       (Task 2)
server/test/pre-commit.test.ts    # runs the hook in a throwaway git repo       (Task 2)
package.json                      # +lint, +prepare scripts, +3 devDependencies (Tasks 1, 2)
CLAUDE.md                         # stack, commands, conventions                (Task 3)
README.md                         # Scripts + "What's yours next" rows          (Task 3)
learning-log/phase-1/session-5-guardrails.md  # note + evidence                 (Task 3)
learning-log/phase-1/README.md    # session 5 row -> done                       (Task 3)
```

The branch for this work is `phase1/session5`, cut from `main`.

---

### Task 1: ESLint config that fails on raw locators

**Files:**
- Create: `eslint.config.js`, `server/test/lint-rules.test.ts`
- Modify: `package.json` (devDependencies, `lint` script)

**Interfaces:**
- Consumes: the existing page objects and specs under `tests/e2e/` (they must lint clean, unchanged).
- Produces: `npm run lint` (exit 0 clean, non-zero on any violation); `eslint.config.js` default export used by Task 2's hook and by CI later.

- [ ] **Step 1: Install**

Run: `npm install --save-dev --save-exact eslint@10.14.0 eslint-plugin-playwright@2.12.1 typescript-eslint@8.72.1`
Expected: exits 0; `package.json` lists the three at exact versions.

- [ ] **Step 2: Write the failing tests** in `server/test/lint-rules.test.ts`

Helper: `async function lint(code: string, filePath = 'tests/e2e/pages/Tmp.ts')` builds `new ESLint({ cwd: <repo root> })` and returns `(await eslint.lintText(code, { filePath }))[0].messages.map((m) => m.ruleId)`. Compute the repo root from `import.meta.url` (`fileURLToPath(new URL('../../', import.meta.url))`).

Tests (each `code` is a one-line TypeScript snippet taking `page: Page`):
- `'flags a CSS page.locator'`: `page.locator('.btn')` → `ruleIds` contains `'playwright/no-raw-locators'`.
- `'flags a locator chained onto getByTestId'`: `page.getByTestId('a').locator('b')` → contains `'playwright/no-raw-locators'`.
- `'flags page.$ element handles as an error'`: `page.$('a')` → the message with ruleId `'playwright/no-element-handle'` has `severity === 2`.
- `'flags every getBy* except getByTestId'`: a `test.each` over `getByRole('button')`, `getByText('x')`, `getByLabel('x')`, `getByPlaceholder('x')`, `getByAltText('x')`, `getByTitle('x')` → contains `'no-restricted-syntax'`.
- `'allows getByTestId with a string, a template literal and a regex'`: three snippets, each as `export const l = (page: Page) => page.getByTestId(...)` with a leading `import type { Page } from '@playwright/test';` → `ruleIds` is `[]`.
- `'does not lint files outside tests/e2e'`: the same `page.locator('.btn')` at `filePath: 'server/src/x.ts'` → `lintText` yields a result with a warning "File ignored because no matching configuration" or no messages; assert `ruleIds` does not contain `'playwright/no-raw-locators'`.
- `'the existing suite lints clean'`: `eslint.lintFiles(['tests/e2e'])` → total `errorCount + warningCount` is `0`.

- [ ] **Step 3: Run to verify they fail**

Run: `npx vitest run server/test/lint-rules.test.ts`
Expected: FAIL (no `eslint.config.js`; ESLint reports "Could not find config file").

- [ ] **Step 4: Create `eslint.config.js`**

Default export `tseslint.config(...)` with one block: `files: ['tests/e2e/**/*.ts']`, `extends: [tseslint.configs.base, playwright.configs['flat/recommended']]`, and rules:
- `'playwright/no-raw-locators': 'error'`
- `'playwright/no-element-handle': 'error'`
- `'no-restricted-syntax': ['error', { selector: "CallExpression[callee.property.name=/^getBy(?!TestId$)/]", message: 'Locate by data-testid only: use getByTestId(...).' }]`

Add a header comment saying what the file enforces and pointing at `CLAUDE.md`. Add the script `"lint": "eslint tests/e2e"` to `package.json`.

- [ ] **Step 5: Run to verify they pass, and that the real command works**

Run: `npx vitest run server/test/lint-rules.test.ts && npm run lint`
Expected: all tests PASS; `npm run lint` exits 0 with no output.

If `the existing suite lints clean` fails on a recommended-plugin rule, fix the offending page object or spec minimally (do not turn the rule off); the last check of this plan found none.

- [ ] **Step 6: Watch it fail for real** (spec: "you watched both happen")

Run: `printf "import type { Page } from '@playwright/test';\nexport const bad = (page: Page) => page.locator('.btn');\n" > tests/e2e/pages/Bad.ts && npm run lint; echo "exit=$?"; rm tests/e2e/pages/Bad.ts`
Expected: output names `playwright/no-raw-locators` for `Bad.ts`; `exit=1`. Keep the output for the learning log (Task 3).

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json eslint.config.js server/test/lint-rules.test.ts
git commit -m "feat: eslint-plugin-playwright guardrail against raw locators"
```

---

### Task 2: Pre-commit hook that lints staged content

**Files:**
- Create: `.githooks/pre-commit` (mode 755), `server/test/pre-commit.test.ts`
- Modify: `package.json` (`prepare` script)

**Interfaces:**
- Consumes: `eslint.config.js` and `npm run lint`'s ESLint install from Task 1.
- Produces: a hook that exits non-zero, printing the ESLint report, when any staged `tests/e2e/**/*.ts` file's *staged content* violates the config; `npm install`/`npm ci` sets `core.hooksPath` to `.githooks`.

- [ ] **Step 1: Write the failing tests** in `server/test/pre-commit.test.ts`

Helper `makeRepo()`: creates a temp dir (`mkdtempSync`), runs `git init`, sets `user.name`/`user.email` locally, copies `eslint.config.js` and `package.json` from the repo root, symlinks the repo's `node_modules`, runs `git config core.hooksPath <absolute path of the real .githooks>`, and makes an initial commit of those files. Helper `commit(repo, message)` runs `git commit -m` with `spawnSync` and returns `{ status, output }` (stdout + stderr). Remove the temp dir in `afterEach`. Give the suite a 30 s timeout (ESLint start-up per commit).

Tests:
- `'blocks a commit that stages page.locator(".btn")'`: write `tests/e2e/pages/Bad.ts` containing a `page.locator('.btn')` page object, `git add`, `commit` → `status !== 0` and `output` contains `playwright/no-raw-locators`.
- `'allows a commit of a clean page object'`: stage a file using only `getByTestId` → `status === 0`.
- `'blocks when the violation is staged and the working tree was then fixed'` (Review Focus 3): stage the bad file, overwrite it on disk with clean content without re-adding → `status !== 0`.
- `'handles a staged file name with a space'` (Review Focus 4): stage `tests/e2e/pages/My Page.ts` with a violation → `status !== 0` and `output` contains `no-raw-locators` (proves the file was linted, not skipped).
- `'ignores commits with no tests/e2e TypeScript file'` (Review Focus 5): stage only `README.md` → `status === 0`, and `output` does not contain `eslint`.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run server/test/pre-commit.test.ts`
Expected: FAIL (the hook path does not exist, so the blocking tests get `status === 0`).

- [ ] **Step 3: Write `.githooks/pre-commit`**

POSIX `sh`, `set -eu`. Behaviour: list staged paths with `git diff --cached --name-only --diff-filter=ACM -z -- 'tests/e2e/*.ts'`, read them NUL-delimited (`while IFS= read -r -d ''` is not POSIX; use `xargs -0` or a bash shebang — choose `#!/usr/bin/env bash`). For each path run `git show ":$path" | npx eslint --stdin --stdin-filename "$path" --max-warnings 0`; collect failures instead of stopping at the first, so one commit attempt shows every violating file. If there are no matching paths, exit 0 without invoking ESLint. On failure print one line `pre-commit: lint failed — fix the locators above (see CLAUDE.md)` to stderr and exit 1. `chmod +x` the file.

- [ ] **Step 4: Add the `prepare` script**

`"prepare": "git config core.hooksPath .githooks || true"` in `package.json` (`|| true` so `npm ci` in a non-git directory or a Docker layer does not fail). Run `npm run prepare` once and confirm `git config core.hooksPath` prints `.githooks`.

- [ ] **Step 5: Run to verify they pass**

Run: `npx vitest run server/test/pre-commit.test.ts`
Expected: all 5 PASS.

- [ ] **Step 6: Watch it block a real commit**

Run: `printf "import type { Page } from '@playwright/test';\nexport const bad = (page: Page) => page.locator('.btn');\n" > tests/e2e/pages/Bad.ts && git add tests/e2e/pages/Bad.ts && git commit -m "should be blocked"; echo "exit=$?"; git restore --staged tests/e2e/pages/Bad.ts; rm tests/e2e/pages/Bad.ts; git status --short`
Expected: ESLint report naming `no-raw-locators`, then the `pre-commit:` line, `exit=1`; `git status --short` prints nothing; `git log -1` is still the Task 1 commit. Keep the output for the learning log.

- [ ] **Step 7: Commit**

```bash
git add .githooks/pre-commit server/test/pre-commit.test.ts package.json
git commit -m "feat: pre-commit hook lints staged tests/e2e files"
```

---

### Task 3: CLAUDE.md, README and learning log

**Files:**
- Create: `CLAUDE.md`, `learning-log/phase-1/session-5-guardrails.md`
- Modify: `README.md` (Scripts table, Layout, "What's yours next" row 5), `learning-log/phase-1/README.md` (row 5 → done)

**Interfaces:**
- Consumes: `npm run lint`, the hook and the test files from Tasks 1-2; commands and layout from `README.md`.
- Produces: `CLAUDE.md` whose locator rule is a single bullet (session `v2-w2-layers` deletes it and relies on lint).

- [ ] **Step 1: Write `CLAUDE.md`** (target under 60 lines)

Sections, in order: **Project** (one sentence + "fake data only, never real patient data or work credentials"); **Stack** (Node 22, Express 5 + TypeScript, React 18 + Vite, MySQL 8.0 in Docker, Playwright, Vitest, ESLint); **Commands** (every `package.json` script that exists, plus `npx vitest run` with the warning that it wipes `clinic_lab`, and `npm run lint`); **Conventions**, as separate one-line bullets each followed by "— enforced by: <what>":
  - Locators: `data-testid` only, `getByTestId` — enforced by: `eslint.config.js` (`no-raw-locators`, restricted `getBy*`) and `.githooks/pre-commit`.
  - Every interactive element in `client/` has a unique `data-testid` — enforced by: `client/test/testids.test.tsx`.
  - Page objects hold locators, specs hold assertions, no `expect` in page objects — enforced by: convention only (say so).
  - No retries, no `waitForTimeout` — enforced by: `playwright.config.ts` / `playwright/no-wait-for-timeout` (recommended set).
  - Never commit `.env`; never run destructive DB scripts against anything but `127.0.0.1` / `clinic_lab` — enforced by: `.gitignore` and `server/src/db/guard.ts`.
  - Do not skip hooks (`--no-verify`) — enforced by: convention only.

- [ ] **Step 2: Update `README.md`**

Add `npm run lint` to the Scripts table and `eslint.config.js`, `.githooks/` to Layout; change row 5 of "What's yours next" to `✅ built (plan: docs/superpowers/plans/2026-11-01-phase1-guardrails.md)`.

- [ ] **Step 3: Write `learning-log/phase-1/session-5-guardrails.md`**

Same headings as `session-4-suite.md`: What we did / Concepts we learnt (three layers: request in CLAUDE.md, guarantee in lint, guarantee at commit time; why `.locator` is not the only way to leave `data-testid`) / Why we need it (use the spec's Why verbatim) / Rule card (`A rule in CLAUDE.md is a request; the same rule in lint and a hook is a guarantee.`) / Evidence (2026-11-01): paste the exit codes and the one `no-raw-locators` line from Task 1 Step 6 and Task 2 Step 6, and the `npm run lint` clean run. Update `learning-log/phase-1/README.md` row 5 to the new note, status `done`.

- [ ] **Step 4: Full verification**

Run: `npm run lint && npm run typecheck && npx vitest run && npm run db:seed && npm test`
Expected: lint silent, typecheck exits 0, all Vitest files pass (the DB-touching ones need `npm run db:up`), `npm test` shows the 10 Playwright specs passing. Re-seed afterwards (Vitest wipes `clinic_lab`).

- [ ] **Step 5: Clean-clone proof** (same bar as session 4)

Run, in an empty temp directory: `git clone <repo> x && cd x && git checkout phase1/session5 && cp <repo>/.env . && npm ci && git config core.hooksPath` then stage a `page.locator('.btn')` file and try to commit.
Expected: `npm ci` ran `prepare` (output `.githooks`), and the commit is blocked with no manual setup. Add one line with the commit hash to the learning log.

- [ ] **Step 6: Commit**

```bash
git add CLAUDE.md README.md learning-log/phase-1
git commit -m "docs: CLAUDE.md conventions and session 5 learning log"
```

---

## Self-review notes

- **Spec coverage:** CLAUDE.md with stack/commands/conventions → Task 3; `no-raw-locators` fails lint → Task 1; pre-commit blocks `page.locator('.btn')` → Task 2; "you watched both happen" → Task 1 Step 6, Task 2 Step 6, evidence in Task 3.
- **Known limit, stated on purpose:** `git commit --no-verify` bypasses the hook. That is why CI (`v2-d-ci`) re-runs `npm run lint` later; the hook is a fast local guard, CI is the real guarantee.
- **Names used across tasks:** `eslint.config.js`, `npm run lint`, `.githooks/pre-commit`, `prepare`, rule id `playwright/no-raw-locators`.
