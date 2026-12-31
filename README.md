# ClinicLab

[![ci](https://github.com/MaksimIleev/clinic-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/MaksimIleev/clinic-lab/actions/workflows/ci.yml)
[![lint](https://github.com/MaksimIleev/clinic-lab/actions/workflows/lint.yml/badge.svg)](https://github.com/MaksimIleev/clinic-lab/actions/workflows/lint.yml)

A small clinic app built end to end in TypeScript: an Express API over MySQL, a React client, and the test and guardrail system around it (Vitest, Playwright, ESLint rules, a pre-commit hook, CI, [evals for an AI feature](#ai-evals), and permission rules for AI coding tools).

It is a portfolio and learning project, built in the open. The roadmap below says what exists and what comes next.

> **Fake data only.** Every patient, appointment and lab result is generated (`faker.seed(42)` plus a few hand-planted edge cases). No real patient data, work code or credentials are ever added.

## What it does

**Staff app** (`#/patients`, `#/book`, `#/results`)
- **Patients:** list and search, with appointment counts; loading, error and empty states.
- **Book appointment:** typed form; the API's validation errors show under each field.
- **Lab results:** staff log in first, then pick a patient and see results with pending values counted. With the seeded data: `doctor1@example.com` / `test-password1` (fake).

**Patient page** (`#/intake`)
- **Patient intake:** a 12-field form a new patient fills in before the first visit. It has its own layout, without the staff navigation; staff open it from "Patient intake form ↗".

**API** (`/api`): patients, appointments (create, list, change status), lab results, intake, login, and three role-protected routes. See [Security status](#security-status) for which routes check a role today.

| Staff app: patients | Patient page: intake |
|---|---|
| ![Patients list with search and appointment counts](screenshots/patients.png) | ![Patient intake form](screenshots/intake.png) |

## Tech stack

| Area | Tools |
|---|---|
| API | Node 22, Express 5, TypeScript (`strict`), Zod (login, env config) |
| Database | MySQL 8.0 in Docker, SQL migrations, deterministic Faker seed |
| Client | React 18, Vite, one plain stylesheet (light and dark) |
| Tests | Vitest (unit, API, guardrail tests), Playwright (UI and API end-to-end) |
| Quality gates | ESLint with `eslint-plugin-playwright` and typed rules, pre-commit hook, GitHub Actions |
| AI feature | Claude API (`@anthropic-ai/sdk`) with structured outputs, Zod validation, code-based evals |
| AI tooling | Claude Code with project rules (`CLAUDE.md`), a permission file and a project skill |

## Quick start

Prerequisites: Node 22 LTS (`.nvmrc`) and Docker Desktop (running).

```bash
cp .env.example .env        # fake, local-only values
npm install
npx playwright install chromium
npm run db:up               # MySQL 8.0 on port 3307
npm run db:seed             # schema + fake dataset
npm run dev                 # API on :3000, client on http://localhost:5173
```

The page header shows `API: ok · DB: up` when everything is running.

## Tests and CI

Every pull request into `main` runs `.github/workflows/ci.yml` (a MySQL 8.0 service container, then typecheck, Vitest and Playwright, with the Playwright HTML report uploaded when it fails) and `lint.yml` (ESLint).

| Layer | Command | What it catches |
|---|---|---|
| Types | `npm run typecheck` | Type errors in server, client and e2e code. Vitest and Playwright strip types without checking them, so only this step catches them |
| Unit and API | `npx vitest run` | Route behaviour against a real MySQL, pure functions, the seed, the database guard, and the guardrails themselves (lint rules and the pre-commit hook have their own tests). **Wipes `clinic_lab`**: re-seed afterwards |
| End-to-end | `npm test` | UI flows and API contracts in Chromium. Global setup resets and seeds the database; loading, error and empty states are forced with `page.route` |
| Lint | `npm run lint` | Locators other than `getByTestId`, `expect` in page objects, `waitForTimeout`, un-awaited promises |

`fixtures/expected.md` documents the seeded dataset and its planted edge cases (NULL email and phone, non-ASCII names, apostrophes, a patient with no appointments), so tests assert known answers.

## AI evals

`server/src/services/lab-explainer/` asks a Claude model (`claude-haiku-5-5`) to explain one lab result in plain English. It must repeat the value exactly and never judge the result, invent a number or give a diagnosis. It is a service with tests and an eval; it is not on the Lab results screen yet.

Two things check it, and they answer different questions:

| | Question | Where |
|---|---|---|
| **Checks at runtime** | May the patient see *this* reply? If not: one retry, then a fallback text | `reply-checks.ts`, called by the explainer |
| **Eval** | How *often* does the real model give a usable, accurate and safe reply? | `npm run eval:explainer` |

**How the eval works**

- **Tasks:** 12 synthetic lab results from the seed, picked to tempt the model: missing values, digits in the test name (`B12`) or unit (`10^9/L`), alarming values, a badly formatted unit.
- **Trials:** 3 per task, because replies vary from run to run.
- **Graders** (code-based, `server/scripts/explainer-graders.ts`): the value and unit match the seeded data, no number comes from anywhere else, no disease is named. A trial passes only when all three agree. A fallback counts as not passed.
- **Transcripts:** the raw reply of every blocked trial is printed, so a failure can be read, not guessed.

**Results**

| Run | Passed |
|---|---|
| Current prompt, 2026-12-26 | 36 of 36 |
| Prompt broken on purpose ("Always name one disease..."), 2026-12-25, 1 trial per task, before the diagnosis grader was extended | 7 of 12 |

**What it found**

- The runtime check blocked the LDL explanation in the first three runs, because the model called LDL the "bad" cholesterol. No unit test had shown that. Fixed in the prompt and in the check, with the real reply as a test.
- With the broken prompt, 7 replies still passed. Reading them showed that all 12 named a disease and that the diagnosis grader had missed 8. Those sentences are now test cases in `server/test/explainer-graders.test.ts`.

**Limits**

- 36 of 36 on synthetic data is a small sample, not proof that the model never fails. That is why the runtime checks and the fallback stay.
- The diagnosis grader is a word list, so it can miss a disease nobody listed. A model-based grader, compared with human labels, is the next step.
- The eval calls the real API and costs money, so it is run by hand and not in CI. It needs `ANTHROPIC_API_KEY` in `.env`.

## Guardrails

Rules are written once in `CLAUDE.md` and enforced by something that fails, not by the instruction alone.

| Rule | Enforced by |
|---|---|
| Locate elements by `data-testid` only | `eslint.config.js`, `.githooks/pre-commit`, CI |
| Every interactive element has a unique `data-testid` | `client/test/testids.test.tsx` |
| Page objects hold locators; specs hold assertions | ESLint `no-restricted-imports` on `tests/e2e/pages` |
| No retries, no `waitForTimeout` | `playwright.config.ts` (`retries: 0`), lint rule |
| Destructive DB scripts only touch `127.0.0.1` / `clinic_lab` | `server/src/db/guard.ts` (tested) |
| What an AI coding tool may run | `.claude/settings.json`: lint and typecheck run freely; anything that resets the database asks first; reading `.env`, `curl`/`wget`, `git push`, `--no-verify` and `db:nuke` are denied |

The pre-commit hook lints the **staged** content of each file. Its tests include a staged violation with a clean working copy, which caught a real gap (see `server/test/pre-commit.test.ts`).

## Security status

Written down plainly so nobody has to guess. All data is fake, but the app is built as if it were not.

**Enforced today**
- Passwords stored as salted `scrypt` hashes, compared in constant time; login answers with one generic 401 for any failure.
- `requireRole` checks the session token and the user's role: no session gives 401, wrong role gives 403. It protects these routes, each with API tests:
  - `GET /api/admin/visits` (doctor)
  - `GET /api/front-desk/schedule` (front desk)
  - `GET /api/patients/:id`, `GET /api/patients/:id/appointments` and `GET /api/patients/:id/lab-results` (doctor, front desk). There is no 403 test for these, because both existing roles are allowed.
- Every write route validates its input and answers 400 with per-field errors; every SQL query uses placeholders.
- `.env` is git-ignored and was never committed; CI uses the fake values from `.env.example`.

**Not enforced yet**
- The patient list and search (`GET /api/patients`) and the appointment routes (`GET` and `POST /api/appointments`, `PATCH /api/appointments/:id/status`) do not check a session or role.
- Only the Lab results screen asks for a login. The staff/patient split is a UI layout only, and hiding a screen protects nothing on its own: the API's 401 does.
- The client keeps the token in memory, so a page refresh logs the user out. There is no logout button, and the client does not return to the login form when a session is no longer valid.
- Sessions live in server memory and are lost on restart.

**Planned**
- Login in front of the whole staff app; the role decides which app a user sees.
- `requireRole` on the remaining patient-data routes, deny by default, with a 401 / 403 / 200 test for each.
- A `patient` role, and intake through a one-time link that expires instead of an open page.
- A read-only database user as the only account any AI feature gets.

## What's next

- [x] Login screen for Lab results: the client sends the session token
- [ ] Role checks on every patient-data route, and the login in front of the whole staff app (see above)
- [ ] Staff view of submitted intakes
- [x] Playwright fixtures for page objects (`tests/e2e/fixtures.ts`); next: move every spec onto them, then fixtures for seeded data and a logged-in session
- [ ] Shared request and response types between API and client, so a server change breaks the client build
- [x] AI lab-result explainer service on the Claude API, with validated output, a safe fallback and [evals](#ai-evals)
- [ ] Show the explanations on the Lab results screen
- [ ] Model-based grader for diagnoses, compared with human labels
- [ ] Prompt-injection tests on patient-entered text
- [ ] Architecture diagram and screenshots in this README

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | API (http://localhost:3000) and Vite client (http://localhost:5173, proxies `/api`) together |
| `npm run db:up` / `db:down` / `db:nuke` | Start MySQL and wait until healthy / stop it (data kept) / stop it and delete its volume |
| `npm run db:reset` | Drops and recreates the seven tables. Refuses any host other than `127.0.0.1`/`localhost` and any database other than `clinic_lab` |
| `npm run db:migrate` | Applies the SQL migrations in `db/migrations` |
| `npm run db:seed` | Resets, then loads the fake dataset described in `fixtures/expected.md` |
| `npm test` | Resets and seeds, then runs Playwright. Starts `npm run dev` itself unless a healthy one is already running |
| `npx vitest run` | Unit, API and guardrail tests. **Wipes `clinic_lab`** |
| `npm run lint` | ESLint on `tests/e2e` and `server` |
| `npm run typecheck` | Type-checks server, client and e2e |
| `npm run eval:explainer` | Runs the [AI eval](#ai-evals) against the real Claude API. Costs money; needs `ANTHROPIC_API_KEY` in `.env` |
| `npm run build` | Builds the client into `client/dist` |

## Layout

```
db/schema.sql, db/migrations/   Schema and versioned migrations
server/src/                     Express app: routes/, middleware/ (requireRole), db/ (pool, guard, reset), services/lab-explainer/, config.ts
server/scripts/                 CLIs behind npm scripts (reset, migrate, seed, AI eval and its graders)
server/test/                    Vitest: API, seed, guard, lint-rule and pre-commit tests
client/src/                     React app: App.tsx, api.ts, views/, components/, hooks/, lib/, styles.css
client/test/                    Vitest: data-testid rules and pure functions
tests/e2e/pages/                Page objects (every locator lives here)
tests/e2e/tests/                Playwright specs, UI and api/ (assertions only)
tests/e2e/fixtures.ts           test.extend: page objects handed to each test by name
tests/e2e/config/               env.ts and global-setup.ts (reset + seed)
fixtures/expected.md            The seeded dataset and its edge cases
.github/workflows/              ci.yml (typecheck, Vitest, Playwright), lint.yml
.claude/                        settings.json (permissions), skills/write-e2e-spec
CLAUDE.md                       Stack, commands and conventions for AI coding tools
```

## Troubleshooting

- **`docker compose up` fails with "port is already allocated" / "address already in use" on 3307** — another service is using host port 3307. Change `DB_PORT` in `.env` (for example `DB_PORT=3308`), then run `npm run db:up` again.
- **`db:reset` says "MySQL not reachable at 127.0.0.1:3307 — is `npm run db:up` running?"** — MySQL is stopped or still on its first boot (20–40 s). Run `npm run db:up`, which waits until it is healthy, then retry.
- **"Invalid or missing environment variables"** — `.env` is missing or incomplete. Run `cp .env.example .env` and check the variables the message names.
- **The page shows `API: degraded · DB: down`** — the API is up but MySQL isn't. Run `npm run db:up`.
- **The page shows `API unreachable`** — the API isn't running. Use `npm run dev` (not `vite` alone).
- **Intake form says "A patient with this email already exists"** — emails are unique per patient. Use another address, or `npm run db:seed` to start over.
- **`npm test` fails or hangs on a dev server that answers 404** — an old `npm run dev` is still holding port 5173. Playwright only reuses a server whose `/api/health` answers. Stop the old one (Ctrl-C in its terminal) and run `npm test` again.
- **`npm test` stops with "MySQL not reachable"** — run `npm run db:up`. The suite wipes and re-seeds `clinic_lab` before every run, so anything you added by hand is lost.
- **"Executable doesn't exist" from Playwright** — run `npx playwright install chromium`.
- **Port 5173 or 3000 in use** — stop the other dev server; Vite uses `strictPort`, so it won't silently move.
