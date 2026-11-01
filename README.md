# clinic-lab

A disposable study project: a tiny fake clinic app (patients, appointments, SMS reminders, payments) used to practise test automation with AI. This repo holds the Phase 1 backbone — local MySQL, schema with a one-command reset, an Express + TypeScript API, a React (Vite) client and Playwright wiring. Everything else is built in the study sessions.

## Fake data only

This repo only ever contains fake, generated data. Never add real patient data, work code or work credentials.

`.env.example` holds fake local-only values. `.env` is git-ignored; never commit it.

## Prerequisites

- Node 22 LTS (`.nvmrc`)
- Docker Desktop (running)

## Quick start

```bash
cp .env.example .env
npm install
npx playwright install chromium
npm run db:up
npm run db:reset
npm run dev
```

Then open http://localhost:5173 — it shows `API: ok · DB: up`. Run `npm run db:seed` for the fake dataset, then use the three pages: `#/patients` (list + search), `#/book` (booking form) and `#/intake` (12-field intake form).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Starts the API (http://localhost:3000) and the Vite client (http://localhost:5173, proxies `/api` to the API) together |
| `npm run db:up` | Starts MySQL 8.0 in Docker on host port `DB_PORT` (3307) and waits until healthy |
| `npm run db:down` | Stops MySQL; data stays in the Docker volume |
| `npm run db:nuke` | Stops MySQL and deletes its volume (all data gone) |
| `npm run db:reset` | Drops and recreates the five tables (`patients`, `appointments`, `sms_reminders`, `payments`, `intake_forms`). Refuses any host other than `127.0.0.1`/`localhost` and any database other than `clinic_lab` |
| `npm run db:seed` | Resets, then loads the `faker.seed(42)` fake dataset described in `fixtures/expected.md` |
| `npm test` | Resets and seeds the database, then runs the Playwright suite (`tests/e2e/tests`). Starts `npm run dev` itself unless a healthy one is already running |
| `npx vitest run` | Runs the backbone tests. **They wipe `clinic_lab`** — re-seed afterwards |
| `npm run lint` | ESLint on `tests/e2e`: fails on raw locators and any `getBy*` other than `getByTestId`. A pre-commit hook (`.githooks/`, installed by `npm install`) runs it on staged files |
| `npm run typecheck` | Type-checks server and client |
| `npm run build` | Builds the client into `client/dist` |

## Layout

```
db/schema.sql            DROP + CREATE for the five tables
server/src/config.ts     loadConfig(): validated env vars
server/src/db/           pool.ts (createPool, pingDb), guard.ts (assertLocalTarget), reset.ts (resetDb)
server/src/app.ts        createApp(): Express app, routes under /api
server/src/routes/       API routes: health, patients (GET), appointments (POST), intake (POST)
server/scripts/          CLIs behind npm scripts (db-reset.ts)
server/test/             Vitest backbone tests + helpers.ts
client/                  React (Vite) app: src/{App.tsx, api.ts, views/}; client/test/ checks the data-testid rules
tests/e2e/pages/         Page objects (one per app page; they hold every locator)
tests/e2e/tests/         Playwright specs (`*.spec.ts`; assertions only)
tests/e2e/config/        env.ts (E2E_BASE_URL) and global-setup.ts (reset + seed before each run)
playwright.config.ts     Playwright config (stays in the root)
eslint.config.js         Lint guardrail for tests/e2e (data-testid only)
.githooks/pre-commit     Lints staged tests/e2e files before each commit
CLAUDE.md                Stack, commands and conventions for Claude Code
learning-log/phase-1/    Evidence from Phase 1 sessions
```

Every interactive element in the client gets a `data-testid`.

## What's yours next

| Session | What you build | Where |
|---|---|---|
| 2 — seed | Fake-data seed script and the expected-results fixture | `server/scripts/seed.ts`, `fixtures/expected.md` |
| 3 — app | ✅ built (plan: `docs/superpowers/plans/2026-11-01-phase1-app.md`): patient list, booking and 12-field intake pages, their API routes, the `intake_forms` table | `client/src/`, `server/src/routes/`, `server/src/app.ts`, `db/schema.sql` |
| 4 — suite | ✅ built (plan: `docs/superpowers/plans/2026-11-01-phase1-suite.md`): page objects, Playwright tests, global setup that resets and seeds | `tests/e2e/`, `playwright.config.ts` |
| 5 — guard | ✅ built (plan: `docs/superpowers/plans/2026-11-01-phase1-guardrails.md`): `CLAUDE.md`, ESLint + `eslint-plugin-playwright`, pre-commit hook | repo root, `.githooks/` |

Keep each session's evidence in `learning-log/phase-1/`.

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
