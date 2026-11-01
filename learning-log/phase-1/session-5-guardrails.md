# Session 5 — CLAUDE.md and guardrails (`v2-w1-guard`)

## What we did
- Added `eslint.config.js`: `eslint-plugin-playwright` recommended rules on `tests/e2e`, with `no-raw-locators`, `no-element-handle` and `no-wait-for-timeout` as errors, plus a restricted-syntax rule that bans every `getBy*` except `getByTestId`.
- Added `.githooks/pre-commit`, which lints the staged content of staged `tests/e2e` files. `npm install` points `core.hooksPath` at it (`prepare` script).
- Wrote `CLAUDE.md` (stack, commands, conventions). Each convention names what enforces it, or says "convention only".
- Wrote Vitest tests for both guardrails: 13 for the lint config, 5 for the hook (run in a throwaway git repo).

## Concepts we learnt
- **Three layers:** a rule in CLAUDE.md is a request to the model; the same rule in lint is a guarantee when code is written; in a pre-commit hook it is a guarantee at commit time.
- **`no-raw-locators` is not enough:** it only catches `.locator()`. `getByRole` and `getByText` also leave `data-testid`, so they need their own rule.
- **Lint what will be committed:** the hook reads the staged blob (`git show :path`), so fixing the file on disk after `git add` does not sneak a violation through.
- **Guardrails can be bypassed:** `git commit --no-verify` skips the hook. CI (later session) is the real guarantee.

## Why we need it
Instructions are requests, guardrails are guarantees. Each rule in CLAUDE.md gets something that checks it.

## Rule card
> A rule in CLAUDE.md is a request; the same rule in lint and a hook is a guarantee.

## Evidence (2026-11-01)
- A `page.locator('.btn')` file: `npm run lint` printed `playwright/no-raw-locators` (1 error).
- `git commit` of the same staged file was blocked: ESLint report, then `pre-commit: lint failed — fix the locators above (see CLAUDE.md)`, exit 1. The file was unstaged and removed; `git log` unchanged.
- Existing suite lints clean (`npm run lint` exit 0).
- Clean-clone proof: fresh clone of branch `phase1/session5` (`85d25ad`), `.env` copied, `npm ci` set `core.hooksPath` to `.githooks`, and staging a `page.locator('.btn')` file was blocked with no manual setup. Full run: lint, typecheck, 73 Vitest tests and 10 Playwright specs pass.
