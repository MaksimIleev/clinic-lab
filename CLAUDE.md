# clinic-lab

A disposable study project: a tiny fake clinic app used to practise test automation with AI. Fake data only — never real patient data, work code or work credentials.

## Stack

Node 22, Express 5 + TypeScript (API), React 18 + Vite (client), MySQL 8.0 in Docker, Playwright (e2e), Vitest (unit/API), ESLint + `eslint-plugin-playwright`.

## Commands

- `npm run db:up` / `db:down` / `db:nuke` — start, stop, or delete the MySQL container and its data
- `npm run db:reset` / `db:seed` — recreate the schema / load the `faker.seed(42)` dataset
- `npm run dev` — API (3000) + client (5173)
- `npm test` — Playwright suite (global setup resets and seeds the database)
- `npx vitest run` — backbone tests; **they wipe `clinic_lab`**, re-seed afterwards
- `npm run lint` — ESLint on `tests/e2e`, `server/`
- `npm run typecheck` — server, client and e2e type check
- CI: `.github/workflows/ci.yml` runs typecheck, Vitest and Playwright (with a MySQL service) on every PR into `main`; `lint.yml` runs ESLint

## Skills

- `/write-e2e-spec <screen or behaviour>` — writes a Playwright spec the ClinicLab way (`.claude/skills/write-e2e-spec/SKILL.md`)

## Conventions

- Locate elements by `data-testid` only, with `getByTestId`; no `page.locator`, CSS, XPath, `getByRole` or `getByText` — enforced by: `eslint.config.js` and `.githooks/pre-commit`.
- Every interactive element in `client/` has a unique `data-testid` — enforced by: `client/test/testids.test.tsx`.
- Page objects hold locators, specs hold assertions; no `expect` in page objects — enforced by the no-restricted-imports block in eslint.config.js and .githooks/pre-commit
- No retries and no `waitForTimeout` — enforced by: `playwright.config.ts` (`retries: 0`) and the lint rule `playwright/no-wait-for-timeout`.
- Never commit `.env`; destructive DB scripts only run against `127.0.0.1` / `clinic_lab` — enforced by: `.gitignore` and `server/src/db/guard.ts`.
- Never skip hooks (`--no-verify`) — enforced by: a deny rule in `.claude/settings.json` (for Claude) and CI, which re-runs lint and every test on the PR whatever happened locally.

## What Claude may do here

Enforced by `.claude/settings.json`, not by this file:

- Runs without asking: `npm run lint`, `npm run typecheck`.
- Asks first: anything that resets the database (`npm test`, `npx playwright test`, `npx vitest run`, `db:reset`, `db:seed`).
- Blocked: reading `.env`, `curl` / `wget`, `git push`, `git commit --no-verify`, `db:nuke`.

This is a basic deny list, not a sandbox: a blocked command can still be reached another way (for example through a script). The database user and the local-only guard in `server/src/db/guard.ts` are the stronger limits.
