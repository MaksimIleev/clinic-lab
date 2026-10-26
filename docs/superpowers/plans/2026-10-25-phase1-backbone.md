# clinic-lab Phase 1 Backbone Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the reusable backbone of `clinic-lab` — Dockerized MySQL 8.0, the four-table schema with a one-command `db:reset`, an Express + TypeScript API skeleton, a React (Vite) client skeleton, and Playwright installed and configured — so every later roadmap session plugs into it.

**Architecture:** One npm package, two source folders: `server/` (Express 5 + TS, raw SQL via `mysql2/promise`) and `client/` (React + Vite). Only MySQL runs in Docker; the app runs on the host with `npm run dev`, which starts the Express API (port 3000) and the Vite dev server (port 5173, proxying `/api` to 3000) together. Schema lives in plain `.sql` files; `db:reset` replays them.

**Tech Stack:** Node 22 LTS, TypeScript 5, Express 5, mysql2, zod (env validation), dotenv, React 18 + Vite, MySQL 8.0 (Docker image `mysql:8.0`), Docker Compose, Vitest + supertest (backbone tests), Playwright (installed + config only), concurrently.

**Spec:** AI Learning Roadmap, Phase 1 "Study project setup" — https://claude.ai/artifact/BMDkDuiavCBz971fSFkZg2 (sessions `v2-w1-db` … `v2-w1-guard`).

---

## Decisions already made (from our Q&A, 2026-10-25)

| Topic | Decision |
|---|---|
| Who builds | Claude builds the **backbone only**. Sessions 2–5 (seed, app pages, Playwright suite, CLAUDE.md + guardrails) are Maksim's exercises via `/learn-maksim`. |
| Runtime | MySQL in Docker, app on host (`npm run dev`). |
| UI | React (Vite) frontend. |
| Layout | One `package.json`, `server/` and `client/` folders. |
| DB layer | Raw SQL: `mysql2` + `.sql` files. No ORM, no migration tool. |
| Test wiring | Playwright installed + config only. No tests. |
| Versions | Node 22 LTS, MySQL 8.0. |
| Location | `~/ai/clinic-lab` on Maksim's Mac. |

## Answered questions (2026-10-25)

- **Q1 — Backbone test runner:** Vitest + supertest, integration tests against the real Docker MySQL.
- **Q2 — Schema columns:** approved as proposed in Task 3. The 12-field intake form table is added by Maksim in session 3.
- **Q3 — Host port:** container 3306 → host **3307**.
- **Q4 — Test database:** none. Tests run against `clinic_lab` and `resetDb` wipes it; this is acceptable because the database is disposable and only ever holds fake data. Re-seed after running tests (seed is session 2).
- **Q5 — Execution:** git repo initialized locally in `~/ai/clinic-lab`; tests run in that repo. *(Exact mechanics pending one follow-up — see the chat.)*
- **Q6 — Playwright `globalSetup`:** left for Maksim in session 4 (it reuses `resetDb` from Task 3).

## Global Constraints

- "`npm run db:reset` drops and recreates the schema (patients, appointments, sms_reminders, payments) in under a minute, and the README states that only fake data is ever used." (spec, `v2-w1-db`)
- "the app runs with `npm run dev`, reads from the local database, and every interactive element has a `data-testid`." (spec, `v2-w1-app`) — applies to the client skeleton too.
- "Never paste work code, work data or real patient data into a session." No real PHI, no work integrations, no real secrets anywhere in the repo.
- "Keep evidence in `clinic-lab/learning-log/`, one folder per phase."
- Node `>=22 <23`; MySQL image `mysql:8.0`; all tables and connections `utf8mb4` / `utf8mb4_0900_ai_ci`.
- `.env` is never committed; `.env.example` holds only fake local values.

## Review Focus

1. **Host port already in use** → `docker compose up` fails; README troubleshooting names the port and the env var to change (`DB_PORT`). (Task 2)
2. **`db:reset` run before MySQL finishes first-boot init (~20–40 s)** → script waits up to 30 s, then fails with one line ("MySQL not reachable at 127.0.0.1:3307 — is `npm run db:up` running?"), not a stack trace. (Task 3, test `resetDb reports unreachable DB clearly`)
3. **Missing or malformed `.env`** → server and scripts fail fast listing every missing/invalid variable by name. (Task 1, test `loadConfig lists missing vars`)
4. **`db:reset` pointed at a non-local or non-lab database** → refuses before connecting — the roadmap's "limit blast radius" rule. (Task 3, test `assertLocalTarget rejects remote host`)
5. **Non-ASCII names** (planted edge case for session 2) → stored and read back identical. (Task 3, test `utf8mb4 round-trip`)

---

## File Structure

```
clinic-lab/
├── package.json              # one package; all scripts
├── tsconfig.json             # base options (strict)
├── tsconfig.server.json      # server/, playwright.config.ts (Node types)
├── client/tsconfig.json      # client/ (DOM + JSX)
├── vite.config.ts            # root: 'client', /api proxy → :3000
├── vitest.config.ts          # backbone tests, loads .env (clinic_lab)
├── playwright.config.ts      # baseURL + webServer only (no tests)
├── docker-compose.yml        # db service only
├── .env.example  .gitignore  .nvmrc  README.md
├── db/
│   └── schema.sql            # DROP + CREATE for the 4 tables
├── server/
│   ├── src/
│   │   ├── config.ts         # loadConfig()
│   │   ├── db/pool.ts        # createPool(), pingDb()
│   │   ├── db/guard.ts       # assertLocalTarget()
│   │   ├── db/reset.ts       # resetDb()
│   │   ├── routes/health.ts  # GET /api/health
│   │   ├── app.ts            # createApp()
│   │   └── index.ts          # boots the server
│   ├── scripts/db-reset.ts   # CLI behind npm run db:reset
│   └── test/                 # *.test.ts (Vitest) + helpers.ts
├── client/
│   ├── index.html
│   └── src/{main.tsx, App.tsx, api.ts}
├── tests/e2e/.gitkeep        # session 4 writes tests here
└── learning-log/phase-1/.gitkeep
```

**Out of scope (your sessions):** `scripts/seed.ts` + `fixtures/expected.md` (session 2); patient list, booking and intake pages and their API routes (session 3); POM, tests and `globalSetup` (session 4); `CLAUDE.md`, ESLint, `eslint-plugin-playwright`, pre-commit hook (session 5).

---

### Task 1: Repo, tooling and validated config

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.server.json`, `vitest.config.ts`, `.env.example`, `.gitignore`, `.nvmrc`, `README.md` (stub: title + "Fake data only" section), `server/src/config.ts`
- Test: `server/test/config.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type DbConfig = { host: string; port: number; database: string; user: string; password: string };
  export type AppConfig = { port: number; db: DbConfig };
  export function loadConfig(env?: NodeJS.ProcessEnv): AppConfig; // defaults to process.env; throws Error
  ```
- Env vars (exact names): `PORT` (default 3000), `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD` (compose only).

- [ ] **Step 1: Scaffold.** `package.json` with `"type": "module"`, `"engines": {"node": ">=22 <23"}`; deps `express@^5`, `mysql2`, `zod`, `dotenv`, `react`, `react-dom`; devDeps `typescript`, `tsx`, `vitest`, `supertest`, `@types/{express,node,supertest,react,react-dom}`, `vite`, `@vitejs/plugin-react`, `@playwright/test`, `concurrently`. `git init`. `.gitignore`: `node_modules/ dist/ client/dist/ .env test-results/ playwright-report/`. `.env.example`: `DB_HOST=127.0.0.1`, `DB_PORT=3307`, `DB_NAME=clinic_lab`, `DB_USER=clinic`, `DB_PASSWORD=clinic_dev_pw`, `MYSQL_ROOT_PASSWORD=root_dev_pw`, `PORT=3000`.
- [ ] **Step 2: Write the failing tests** in `server/test/config.test.ts`:
  ```ts
  test('loadConfig parses a valid env', () => {
    const c = loadConfig({ DB_HOST: '127.0.0.1', DB_PORT: '3307', DB_NAME: 'clinic_lab', DB_USER: 'clinic', DB_PASSWORD: 'x' });
    expect(c).toEqual({ port: 3000, db: { host: '127.0.0.1', port: 3307, database: 'clinic_lab', user: 'clinic', password: 'x' } });
  });
  test('loadConfig lists missing vars', () => {
    expect(() => loadConfig({ DB_HOST: '127.0.0.1' })).toThrow(/DB_PORT.*DB_NAME.*DB_USER.*DB_PASSWORD/s);
  });
  test('loadConfig rejects non-numeric DB_PORT', () => {
    expect(() => loadConfig({ DB_HOST: 'h', DB_PORT: 'abc', DB_NAME: 'n', DB_USER: 'u', DB_PASSWORD: 'p' })).toThrow(/DB_PORT/);
  });
  ```
- [ ] **Step 3: Run** `npx vitest run server/test/config.test.ts` — Expected: FAIL (module not found).
- [ ] **Step 4: Implement** `loadConfig` with a zod schema (`z.coerce.number().int().positive()` for ports); on failure throw one `Error` whose message lists every failing variable name.
- [ ] **Step 5: Run** `npx vitest run server/test/config.test.ts` — Expected: 3 passed. `npx tsc -p tsconfig.server.json --noEmit` — exit 0.
- [ ] **Step 6: Commit** `chore: scaffold clinic-lab with validated config`

### Task 2: Disposable MySQL 8.0 in Docker

**Files:**
- Create: `docker-compose.yml`
- Modify: `package.json` (scripts), `README.md` (Quick start + troubleshooting)

**Interfaces:**
- Produces: service `db`, image `mysql:8.0`, container 3306 → host `${DB_PORT:-3307}`, named volume `clinic_lab_mysql`, env from `.env` (`MYSQL_DATABASE=${DB_NAME}`, `MYSQL_USER=${DB_USER}`, `MYSQL_PASSWORD=${DB_PASSWORD}`, `MYSQL_ROOT_PASSWORD`), `command: --character-set-server=utf8mb4 --collation-server=utf8mb4_0900_ai_ci`, healthcheck `mysqladmin ping -h 127.0.0.1` (interval 5s, retries 12).
- Scripts: `db:up` = `docker compose up -d --wait db`; `db:down` = `docker compose down`; `db:nuke` = `docker compose down -v` (deletes the volume).

- [ ] **Step 1: Write** the compose file and scripts as above.
- [ ] **Step 2: Verify** `npm run db:up` — Expected: exits 0 once healthy; `docker compose ps` shows `db` as `healthy`.
- [ ] **Step 3: Verify** `docker compose exec db mysql -uclinic -pclinic_dev_pw -e "SHOW DATABASES; SELECT @@character_set_server;"` — Expected: lists `clinic_lab`; charset `utf8mb4`.
- [ ] **Step 4: Verify** `npm run db:nuke && npm run db:up` — Expected: clean recreate, healthy again.
- [ ] **Step 5: README** — Quick start (`cp .env.example .env`, `npm install`, `npm run db:up`) and a troubleshooting line for port in use (change `DB_PORT` in `.env`).
- [ ] **Step 6: Commit** `feat: add disposable MySQL 8.0 via docker compose`

### Task 3: Schema, safety guard and `db:reset`

**Files:**
- Create: `db/schema.sql`, `server/src/db/pool.ts`, `server/src/db/guard.ts`, `server/src/db/reset.ts`, `server/scripts/db-reset.ts`, `server/test/helpers.ts`
- Test: `server/test/guard.test.ts`, `server/test/reset.test.ts`
- Modify: `package.json` (`db:reset` = `tsx server/scripts/db-reset.ts`)

**Interfaces:**
- Consumes: `DbConfig`, `loadConfig` (Task 1); running `db` service (Task 2).
- Produces:
  ```ts
  // pool.ts
  export function createPool(db: DbConfig): Pool;            // mysql2/promise, charset 'utf8mb4'
  export function pingDb(pool: Pool): Promise<boolean>;      // never throws
  // guard.ts
  export const ALLOWED_HOSTS = ['127.0.0.1', 'localhost'] as const;
  export const ALLOWED_DATABASES = ['clinic_lab'] as const;
  export function assertLocalTarget(db: DbConfig): void;     // throws Error naming the bad host/db
  // reset.ts
  export const LAB_TABLES = ['patients', 'appointments', 'sms_reminders', 'payments'] as const;
  export function resetDb(db: DbConfig, opts?: { schemaPath?: string; waitMs?: number }): Promise<{ tables: string[]; ms: number }>;
  ```

**Proposed schema (Q2 — please review).** InnoDB, `utf8mb4_0900_ai_ci`. Every table has `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY` and `created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP`. `schema.sql` drops child-first (`payments`, `sms_reminders`, `appointments`, `patients`) and then creates. FKs use `ON DELETE CASCADE`.

| Table | Columns (besides `id`, `created_at`) |
|---|---|
| `patients` | `first_name VARCHAR(100) NOT NULL`, `last_name VARCHAR(100) NOT NULL`, `date_of_birth DATE NOT NULL`, `email VARCHAR(255) NULL UNIQUE`, `phone VARCHAR(20) NULL` (NULL allowed — spec edge case) |
| `appointments` | `patient_id` FK → `patients`, `scheduled_at DATETIME NOT NULL`, `reason VARCHAR(255) NULL`, `status ENUM('scheduled','completed','cancelled','no_show') NOT NULL DEFAULT 'scheduled'` |
| `sms_reminders` | `appointment_id` FK → `appointments`, `to_phone VARCHAR(20) NOT NULL`, `body VARCHAR(320) NOT NULL`, `status ENUM('queued','sent','delivered','failed') NOT NULL DEFAULT 'queued'`, `sent_at DATETIME NULL` |
| `payments` | `appointment_id` FK → `appointments`, `amount_cents INT UNSIGNED NOT NULL`, `currency CHAR(3) NOT NULL DEFAULT 'USD'`, `status ENUM('pending','succeeded','failed','refunded') NOT NULL DEFAULT 'pending'`, `provider_ref VARCHAR(64) NULL` (fake Stripe-style id) |

- [ ] **Step 1: Write failing guard tests** (`guard.test.ts`, no DB needed; `cfg()` builds a valid local `DbConfig` with overrides):
  ```ts
  test('assertLocalTarget accepts local lab db', () =>
    expect(() => assertLocalTarget(cfg({ host: '127.0.0.1', database: 'clinic_lab' }))).not.toThrow());
  test('assertLocalTarget rejects remote host', () =>
    expect(() => assertLocalTarget(cfg({ host: 'db.prod.example.com' }))).toThrow(/db\.prod\.example\.com/));
  test('assertLocalTarget rejects non-lab database', () =>
    expect(() => assertLocalTarget(cfg({ database: 'pd_api' }))).toThrow(/pd_api/));
  ```
- [ ] **Step 2: Run** `npx vitest run server/test/guard.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `guard.ts`.
- [ ] **Step 4: Run** the same command — Expected: 3 passed.
- [ ] **Step 5: Write failing reset tests** (`reset.test.ts`, against `clinic_lab` — these wipe it; `testDb` comes from `loadConfig()` with `.env` loaded by `vitest.config.ts`; helpers `insertPatient`, `insertAppointment`, `count`, `firstName` live in `helpers.ts`):
  ```ts
  test('resetDb creates exactly the four lab tables', async () => {
    const r = await resetDb(testDb);
    expect([...r.tables].sort()).toEqual(['appointments', 'patients', 'payments', 'sms_reminders']);
  });
  test('resetDb is idempotent and wipes rows', async () => {
    await resetDb(testDb); await insertPatient(testDb, 'Ann');
    await resetDb(testDb);
    expect(await count(testDb, 'patients')).toBe(0);
  });
  test('resetDb finishes in under a minute', async () => {
    expect((await resetDb(testDb)).ms).toBeLessThan(60_000);
  });
  test('utf8mb4 round-trip', async () => {
    await resetDb(testDb); const name = 'Zoë Ñúñez 李 🩺';
    await insertPatient(testDb, name);
    expect(await firstName(testDb)).toBe(name);
  });
  test('appointments.patient_id is a foreign key', async () => {
    await resetDb(testDb);
    await expect(insertAppointment(testDb, { patientId: 999 })).rejects.toThrow(/foreign key/i);
  });
  test('resetDb refuses a non-local target before connecting', async () => {
    await expect(resetDb({ ...testDb, host: '10.0.0.5' })).rejects.toThrow(/10\.0\.0\.5/);
  });
  test('resetDb reports unreachable DB clearly', async () => {
    await expect(resetDb({ ...testDb, port: 3999 }, { waitMs: 1000 })).rejects.toThrow(/not reachable at 127\.0\.0\.1:3999/);
  });
  ```
- [ ] **Step 6: Run** `npx vitest run server/test/reset.test.ts` — Expected: FAIL.
- [ ] **Step 7: Implement** `schema.sql`, `pool.ts`, `reset.ts`. `resetDb`: call `assertLocalTarget` first; open one connection with `multipleStatements: true` (reset only — the app pool keeps it off); retry the connect every 1 s until `waitMs` (default 30 000) and then throw the "not reachable" message; run `schema.sql`; return table names from `information_schema.tables` for that schema plus elapsed ms.
- [ ] **Step 8: Run** `npx vitest run` — Expected: all config, guard and reset tests pass.
- [ ] **Step 9: CLI.** `server/scripts/db-reset.ts`: `import 'dotenv/config'`, `loadConfig()`, `resetDb()`, print `Reset clinic_lab: 4 tables in <ms> ms`; on failure print only the error message and exit 1. Verify `npm run db:reset` — Expected: that line, exit 0.
- [ ] **Step 10: Commit** `feat: schema and guarded db:reset`

### Task 4: Express + TypeScript API skeleton

**Files:**
- Create: `server/src/app.ts`, `server/src/routes/health.ts`, `server/src/index.ts`
- Test: `server/test/health.test.ts`
- Modify: `package.json` (`dev:server` = `tsx watch server/src/index.ts`)

**Interfaces:**
- Consumes: `loadConfig`, `createPool`, `pingDb`.
- Produces:
  ```ts
  export function createApp(deps: { pool: Pool }): Express;   // app.ts; express.json(), routes under /api
  // GET /api/health → 200 { status: 'ok', db: 'up' } | 503 { status: 'degraded', db: 'down' }
  // unknown /api/* → 404 { error: 'Not found' }
  ```
  Session 3 adds its routes to `createApp` the same way.

- [ ] **Step 1: Write failing tests** with supertest:
  ```ts
  test('GET /api/health reports db up', async () => {
    const res = await request(createApp({ pool: createPool(testDb) })).get('/api/health');
    expect(res.status).toBe(200); expect(res.body).toEqual({ status: 'ok', db: 'up' });
  });
  test('GET /api/health reports db down with 503', async () => {
    const res = await request(createApp({ pool: createPool({ ...testDb, port: 3999 }) })).get('/api/health');
    expect(res.status).toBe(503); expect(res.body).toEqual({ status: 'degraded', db: 'down' });
  });
  test('unknown /api route returns JSON 404', async () => {
    const res = await request(createApp({ pool: createPool(testDb) })).get('/api/nope');
    expect(res.status).toBe(404); expect(res.body).toEqual({ error: 'Not found' });
  });
  ```
- [ ] **Step 2: Run** `npx vitest run server/test/health.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `createApp`, `health.ts` (uses `pingDb`), `index.ts` (`dotenv/config`, `loadConfig`, listen on `config.port`, log `API on http://localhost:3000`).
- [ ] **Step 4: Run** `npx vitest run` — Expected: all pass.
- [ ] **Step 5: Verify** `npm run dev:server`, then `curl -s localhost:3000/api/health` — Expected: `{"status":"ok","db":"up"}`.
- [ ] **Step 6: Commit** `feat: express api skeleton with health check`

### Task 5: React (Vite) client skeleton and `npm run dev`

**Files:**
- Create: `vite.config.ts`, `client/tsconfig.json`, `client/index.html`, `client/src/main.tsx`, `client/src/App.tsx`, `client/src/api.ts`
- Modify: `package.json` — `dev:client` = `vite`; `dev` = `concurrently -n api,web "npm:dev:server" "npm:dev:client"`; `build` = `vite build`; `typecheck` = `tsc -p tsconfig.server.json --noEmit && tsc -p client/tsconfig.json --noEmit`

**Interfaces:**
- Consumes: `GET /api/health` (Task 4).
- Produces: `export function getHealth(): Promise<{ status: string; db: string }>` in `client/src/api.ts`. `App` renders `<h1 data-testid="app-title">clinic-lab</h1>` and `<p data-testid="api-health">` showing `API: ok · DB: up`, `API: degraded · DB: down`, or `API unreachable`. Vite: `root: 'client'`, port 5173 with `strictPort: true`, `server.proxy['/api'] = 'http://localhost:3000'`.

- [ ] **Step 1: Write** the files above.
- [ ] **Step 2: Verify** `npm run typecheck` — Expected: exit 0. `npm run build` — Expected: `client/dist` built, exit 0.
- [ ] **Step 3: Verify** `npm run dev`, then `curl -s localhost:5173/api/health` — Expected: `{"status":"ok","db":"up"}` (proxy works); http://localhost:5173 shows the title and `API: ok · DB: up`.
- [ ] **Step 4: Verify** with the DB stopped (`npm run db:down`) and the page reloaded — Expected: `API: degraded · DB: down`, no blank screen.
- [ ] **Step 5: Commit** `feat: react vite client skeleton and combined dev script`

### Task 6: Playwright config, learning log, README, final check

**Files:**
- Create: `playwright.config.ts`, `tests/e2e/.gitkeep`, `learning-log/phase-1/.gitkeep`
- Modify: `README.md` (final), `package.json` (`test` = `playwright test`)

**Interfaces:**
- Produces: `playwright.config.ts` with `testDir: 'tests/e2e'`, `use.baseURL: 'http://localhost:5173'`, `webServer: { command: 'npm run dev', url: 'http://localhost:5173', reuseExistingServer: true }`, one `chromium` project. No `globalSetup` (Maksim adds it in session 4). README documents `npx playwright install chromium`.

- [ ] **Step 1: Write** the config and folders.
- [ ] **Step 2: Verify** `npx playwright test --list` — Expected: no config errors, zero tests listed.
- [ ] **Step 3: README final** — sections: what this is; **Fake data only** ("This repo only ever contains fake, generated data. Never add real patient data, work code or work credentials."); prerequisites (Node 22, Docker Desktop); quick start; scripts table (`dev`, `db:up`, `db:down`, `db:nuke`, `db:reset`, `test`, `typecheck`, `build`); layout; "What's yours next" listing sessions 2–5 and the folders each touches; troubleshooting.
- [ ] **Step 4: Final check on your Mac:** `cp .env.example .env && npm install && npm run db:up && npm run db:reset && npx vitest run && npm run dev` — Expected: reset line printed well under 60 s, all backbone tests pass, http://localhost:5173 shows `API: ok · DB: up`.
- [ ] **Step 5: Commit** `docs: readme, playwright config and learning log`

---

## Self-review notes

- Spec coverage: `v2-w1-db` fully covered (Tasks 2–3; README in Task 6). `v2-w1-seed`, `v2-w1-app` pages, `v2-w1-suite` and `v2-w1-guard` are deliberately left to you; the backbone gives each its hook (`resetDb`, `createApp`, `tests/e2e`, `webServer`).
- `data-testid` rule applied to the client skeleton from day one.
- Names checked across tasks: `DbConfig`, `loadConfig`, `createPool`, `pingDb`, `assertLocalTarget`, `resetDb`, `createApp`, `getHealth`.
