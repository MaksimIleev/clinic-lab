# clinic-lab Phase 1 Playwright Suite (Session 4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give `clinic-lab` a Playwright suite organised as `tests/e2e/{pages,tests,config}` with one page object per app page, specs that drive the app only through those page objects, and a global setup that resets and seeds the database before every run.

**Architecture:** `playwright.config.ts` stays in the repo root and points into `tests/e2e/`. Page objects (`pages/`) own every locator and user action; specs (`tests/`) own the assertions; `config/` holds the env loader and the global setup. Test ids are imported from `client/src/testids.ts`, so the app and the suite can never disagree about a `data-testid`. The database is reset once per run (global setup), and specs are written so each passes alone and in any order.

**Tech Stack:** `@playwright/test` 1.64 (already installed), TypeScript, zod and dotenv (already installed), Vitest for the config unit tests, the existing `seedDb` / `resetDb`.

**Spec:** AI Learning Roadmap, Phase 1, session `v2-w1-suite` — https://claude.ai/artifact/BMDkDuiavCBz971fSFkZg2. Depends on the app from `docs/superpowers/plans/2026-11-01-phase1-app.md` (branch `phase1/session3`, not yet merged: start this work from that branch or merge it first).

## Global Constraints

- Spec, `v2-w1-suite`: "a Playwright suite with one POM and three tests" — "`npm test` passes from a clean clone, and global setup resets the database so runs don't depend on each other." This plan builds one POM per app page (three) and at least one test per POM, which meets that.
- Your layout (2026-11-01): `tests/e2e/pages/` for page objects, `tests/e2e/tests/` for every test file, `tests/e2e/config/` for env and setup config; `playwright.config.ts` stays in the repo root.
- Locators are `getByTestId` only. No CSS, XPath or `page.locator(...)` anywhere under `tests/e2e/` (session 5's `no-raw-locators` rule will enforce this later; follow it from day one). Specs never touch `page` locators directly — they call page-object methods.
- Fake data only. The suite wipes `clinic_lab` on every run; it refuses any non-local host or database (existing guard).
- No retries, no `waitForTimeout`: a flaky test must fail visibly, not be hidden.
- Node `>=22 <23`; test files are `*.spec.ts`.

## Review Focus

1. **MySQL is not running when `npm test` starts** → global setup fails with the one-line message `MySQL not reachable at 127.0.0.1:<port> — is \`npm run db:up\` running?`, not a stack trace. Test in Task 1.
2. **`.env` points at a non-local host or a non-lab database** → global setup refuses before wiping anything, and the message names the host. Test in Task 1.
3. **`E2E_BASE_URL` is malformed** (for example `localhost:5173`, no scheme) → fails fast naming `E2E_BASE_URL`. Test in Task 1.
4. **Tests leak state into each other** (booking and intake write rows) → every spec passes when run alone, and two full runs in a row both pass. Checked in Task 5.
5. **A stale dev server already owns port 5173** (your current one returns 404 for every URL) → Playwright must fail loudly instead of testing the wrong code. The `webServer` health URL is `<baseURL>/api/health`, so a server that cannot answer it is never reused; the README names the fix. Checked in Task 1 and Task 5.

---

## File Structure

```
playwright.config.ts                   # stays in the root; points into tests/e2e/ (Task 1)
tests/e2e/
  config/
    env.ts                             # loadE2eEnv(), e2eEnv                    (Task 1)
    global-setup.ts                    # prepareDatabase(), default globalSetup  (Task 1)
  pages/
    PatientsPage.ts                    # (Task 2)
    BookingPage.ts                     # (Task 3)
    IntakePage.ts                      # (Task 4)
  tests/
    app.spec.ts                        # home page + health                      (Task 1)
    patients.spec.ts  booking.spec.ts  intake.spec.ts   # (Tasks 2-4)
  tsconfig.json                        # DOM + Node types for the suite          (Task 1)
server/test/e2e-config.test.ts         # Vitest tests for env.ts and global-setup.ts (Task 1)
```

`tests/e2e/.gitkeep` is deleted in Task 1.

## Conventions used by every task

- **Page object shape:** `export class XPage { constructor(private readonly page: Page) {} ... }`. Methods that navigate or act are `async` and return `Promise<void>`; methods that only locate are synchronous and return a `Locator`. Page objects contain no `expect`.
- **Specs** build the page object in the test body (`const patients = new PatientsPage(page)`), act through it and assert with `expect(<locator>)...` using Playwright's web-first assertions.
- **Seed facts the specs rely on** (from `fixtures/expected.md`): patient 1 is `Ann Becker` with 2 appointments; patient 2 is `Zoë Ñúñez 李 🩺`; patient 3 is `Sean O'Brien`; patient 8 is `Olga Petrova` with 0 appointments. Specs use only these planted rows, never total counts, so they hold after other specs have added rows.

---

### Task 1: Folder structure, env config, global setup, root config

**Files:**
- Create: `tests/e2e/config/env.ts`, `tests/e2e/config/global-setup.ts`, `tests/e2e/tests/app.spec.ts`, `tests/e2e/tsconfig.json`
- Delete: `tests/e2e/.gitkeep`
- Modify: `playwright.config.ts`, `server/scripts/seed.ts` (`seedDb` gains an options argument), `package.json` (`typecheck` also runs `tsc -p tests/e2e/tsconfig.json --noEmit`), `.env.example` (add commented `# E2E_BASE_URL=http://localhost:5173`)
- Test: `server/test/e2e-config.test.ts`

**Interfaces:**
- Consumes: `loadConfig`, `DbConfig` (`server/src/config.ts`), `seedDb`, `testDb` (`server/test/helpers.ts`), `count`, `TID` (`client/src/testids.ts`).
- Produces:
  ```ts
  // tests/e2e/config/env.ts
  export type E2eEnv = { baseURL: string };
  export function loadE2eEnv(env?: NodeJS.ProcessEnv): E2eEnv;   // E2E_BASE_URL, default 'http://localhost:5173', must be an http(s) URL; throws Error naming E2E_BASE_URL
  export const e2eEnv: E2eEnv;                                    // module imports 'dotenv/config' first, then loadE2eEnv()
  // tests/e2e/config/global-setup.ts
  export function prepareDatabase(db: DbConfig, opts?: { waitMs?: number }): Promise<void>;   // = seedDb(db, opts): reset + seed
  export default function globalSetup(): Promise<void>;           // prepareDatabase(loadConfig().db) after dotenv
  // server/scripts/seed.ts
  export function seedDb(db: DbConfig, opts?: { waitMs?: number }): Promise<SeedCounts>;     // opts passed to resetDb
  ```
  `playwright.config.ts` (root): `testDir: './tests/e2e/tests'`, `testMatch: '**/*.spec.ts'`, `globalSetup: './tests/e2e/config/global-setup.ts'`, `fullyParallel: false`, `workers: 1`, `retries: 0`, `use.baseURL: e2eEnv.baseURL`, `webServer: { command: 'npm run dev', url: \`${e2eEnv.baseURL}/api/health\`, reuseExistingServer: true }`, one `chromium` project.

- [ ] **Step 1: Write failing tests** in `server/test/e2e-config.test.ts`:
  ```ts
  test('loadE2eEnv defaults the base URL to the Vite dev server')            // loadE2eEnv({}) → { baseURL: 'http://localhost:5173' }
  test('loadE2eEnv rejects a base URL without a scheme')                     // { E2E_BASE_URL: 'localhost:5173' } throws /E2E_BASE_URL/
  test('prepareDatabase resets and seeds the lab database')                  // insertPatient(testDb,'Junk'); await prepareDatabase(testDb); count patients is 20 and firstName(testDb) is not 'Junk'
  test('prepareDatabase refuses a non-local host before wiping anything')    // host '10.0.0.5' rejects /10\.0\.0\.5/
  test('prepareDatabase reports an unreachable database in one line')        // port 3999, { waitMs: 1000 } rejects /MySQL not reachable at 127\.0\.0\.1:3999/
  ```
- [ ] **Step 2: Run** `npx vitest run server/test/e2e-config.test.ts` — Expected: FAIL (modules not found).
- [ ] **Step 3: Implement** `env.ts` (zod schema with `z.url()` restricted to `http:`/`https:`), `global-setup.ts`, and the `seedDb` options argument.
- [ ] **Step 4: Run** `npx vitest run` — Expected: all tests pass (existing 51 plus the new 5).
- [ ] **Step 5: Restructure.** Delete `.gitkeep`; write `tests/e2e/tests/app.spec.ts` with one test:
  ```ts
  test('home page shows the title and a healthy API and DB', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId(TID.app.title)).toHaveText('clinic-lab');
    await expect(page.getByTestId(TID.app.health)).toHaveText('API: ok · DB: up');
  });
  ```
  Write `tests/e2e/tsconfig.json` (extends `../../tsconfig.json`, `lib: ["ES2023","DOM","DOM.Iterable"]`, `types: ["node"]`, `include: ["."]`), update `playwright.config.ts`, the `typecheck` script and `.env.example`.
- [ ] **Step 6: Verify** `npm run typecheck` — Expected: exit 0. `npx playwright test --list` — Expected: lists `app.spec.ts › home page shows…`, no config errors.
- [ ] **Step 7: Verify the reset.** Insert a junk patient (`docker compose exec -T db mysql -uclinic -pclinic_dev_pw clinic_lab -e "INSERT INTO patients (first_name,last_name,date_of_birth) VALUES ('Junk','Row','1990-01-01')"`), run `npm test` — Expected: 1 passed; then `SELECT COUNT(*) FROM patients` — Expected: 20 (the junk row is gone). If Playwright fails because a stale dev server answers 404 on :5173, restart `npm run dev` in its terminal and re-run (Review Focus 5).
- [ ] **Step 8: Commit** `test: e2e folder structure, env config and global setup`

### Task 2: PatientsPage and its spec

**Files:**
- Create: `tests/e2e/pages/PatientsPage.ts`, `tests/e2e/tests/patients.spec.ts`

**Interfaces:**
- Consumes: `TID.patients`, `patientRowId` from `client/src/testids.ts`.
- Produces:
  ```ts
  export class PatientsPage {
    constructor(page: Page);
    goto(): Promise<void>;                 // page.goto('/#/patients')
    search(text: string): Promise<void>;   // fills TID.patients.search
    row(id: number): Locator;              // getByTestId(patientRowId(id))
    rows(): Locator;                       // getByTestId(/^patient-row-/)
    emptyState(): Locator;                 // TID.patients.empty
  }
  ```

- [ ] **Step 1: Write the failing spec** `patients.spec.ts`:
  ```ts
  test('searching 李 finds only Zoë Ñúñez')       // goto, search('李'); expect(rows()).toHaveCount(1); expect(row(2)).toContainText('Zoë Ñúñez')
  test('a % search shows the empty state')        // search('%'); expect(emptyState()).toBeVisible(); expect(rows()).toHaveCount(0)
  test('seeded patients are listed with their appointment counts')   // expect(row(1)).toContainText('Ann Becker'); expect(row(3)).toContainText("Sean O'Brien"); never assert total counts
  ```
- [ ] **Step 2: Run** `npx playwright test patients.spec.ts` — Expected: FAIL (cannot import `PatientsPage`).
- [ ] **Step 3: Implement** `PatientsPage` as specified.
- [ ] **Step 4: Run** `npx playwright test patients.spec.ts` — Expected: 3 passed.
- [ ] **Step 5: Commit** `test: PatientsPage object and patients spec`

### Task 3: BookingPage and its spec

**Files:**
- Create: `tests/e2e/pages/BookingPage.ts`, `tests/e2e/tests/booking.spec.ts`

**Interfaces:**
- Consumes: `TID.booking`; `PatientsPage` (Task 2) for the follow-up check.
- Produces:
  ```ts
  export class BookingPage {
    constructor(page: Page);
    goto(): Promise<void>;                                                       // '/#/book'
    book(input: { patientId: number; scheduledAt: string; reason?: string }): Promise<void>;   // selectOption(String(patientId)), fill datetime ('YYYY-MM-DDTHH:mm'), optional reason, click submit
    success(): Locator;                                                          // TID.booking.success
    error(): Locator;                                                            // TID.booking.error
  }
  ```

- [ ] **Step 1: Write the failing spec** `booking.spec.ts` (all times in 2031 so they stay in the future):
  ```ts
  test('booking an appointment for Olga shows a confirmation and raises her count to 1')
      // book({ patientId: 8, scheduledAt: '2031-05-04T09:30', reason: 'E2E check' }); expect(success()).toContainText('2031-05-04 09:30:00');
      // then patients.goto(); expect(patients.row(8)).toContainText('Olga Petrova') and its appointment cell to be '1'
  test('booking the same patient at the same time twice shows the conflict message')
      // second book() with the same input; expect(error()).toContainText('already has an appointment at that time')
  test('a time in the past is rejected')
      // book({ patientId: 8, scheduledAt: '2020-01-01T09:00' }); expect(error()).toContainText('Must be in the future')
  ```
  To keep the tests independent of order, only the first test uses patient 8 (Olga, whose count must become exactly 1); the second and third use patient 5 (Noor Haddad, `2031-06-01T10:00`) so they never change Olga's count.
- [ ] **Step 2: Run** `npx playwright test booking.spec.ts` — Expected: FAIL (cannot import `BookingPage`).
- [ ] **Step 3: Implement** `BookingPage`.
- [ ] **Step 4: Run** `npx playwright test booking.spec.ts` — Expected: 3 passed.
- [ ] **Step 5: Commit** `test: BookingPage object and booking spec`

### Task 4: IntakePage and its spec

**Files:**
- Create: `tests/e2e/pages/IntakePage.ts`, `tests/e2e/tests/intake.spec.ts`

**Interfaces:**
- Consumes: `TID.intake`, `intakeErrorId`, `IntakeField` from `client/src/testids.ts`; `PatientsPage` (Task 2).
- Produces:
  ```ts
  export type IntakeData = {
    firstName: string; lastName: string; dateOfBirth: string;            // 'YYYY-MM-DD'
    sex: 'female' | 'male' | 'other' | 'prefer_not_to_say';
    email?: string; phone?: string; addressLine?: string; city?: string; postalCode?: string;
    insuranceProvider?: 'none' | 'fake_health_plus' | 'demo_mutual' | 'sample_care';
    allergies?: string; consent?: boolean;                                // consent defaults to true
  };
  export class IntakePage {
    constructor(page: Page);
    goto(): Promise<void>;                              // '/#/intake'
    fill(data: IntakeData): Promise<void>;              // fills every provided field; sex via the matching radio id; consent via check()
    submit(): Promise<void>;                            // clicks TID.intake.submit
    fieldError(field: IntakeField): Locator;            // getByTestId(intakeErrorId(field))
    success(): Locator;  error(): Locator;
  }
  ```

- [ ] **Step 1: Write the failing spec** `intake.spec.ts`:
  ```ts
  test('submitting an empty form lists the five required fields')
      // goto, submit; expect fieldError for firstName, lastName, dateOfBirth, sex, consentTreatment each visible
  test('a complete intake registers the patient, who is then searchable')
      // fill all 12 fields with firstName 'Mia', lastName "D'Arcy 李", email 'mia.darcy@example.test'; submit;
      // expect(success()).toContainText('registered'); patients.goto(); search('李'); expect(rows()).toHaveCount(2)   // Zoë and the new patient
  test('reusing an email shows the duplicate message under the email field')
      // fill with email 'ann.becker@example.test' (seeded); submit; expect(fieldError('email')).toContainText('already exists')
  ```
- [ ] **Step 2: Run** `npx playwright test intake.spec.ts` — Expected: FAIL (cannot import `IntakePage`).
- [ ] **Step 3: Implement** `IntakePage`.
- [ ] **Step 4: Run** `npx playwright test intake.spec.ts` — Expected: 3 passed.
- [ ] **Step 5: Commit** `test: IntakePage object and intake spec`

### Task 5: Isolation, clean-clone check and docs

**Files:**
- Modify: `README.md` (scripts table `test` row, layout block for `tests/e2e/{pages,tests,config}`, "What's yours next" session 4 row, troubleshooting lines for "stale dev server" and "MySQL not reachable during npm test"), `learning-log/phase-1/session-4.md` (new evidence note)

- [ ] **Step 1: Verify no raw locators.** `grep -rnE "\.locator\(|xpath|css=" tests/e2e` — Expected: no output.
- [ ] **Step 2: Verify isolation.** Run each spec alone (`npx playwright test patients.spec.ts`, then `booking.spec.ts`, then `intake.spec.ts`), then `npm test` twice in a row — Expected: every run passes (each run starts from a freshly seeded database).
- [ ] **Step 3: Verify the clean clone.** Stop `npm run dev` first (a running dev server on :3000/:5173 would be reused). Then: `git clone . $TMPDIR/clinic-lab-clean && cd $TMPDIR/clinic-lab-clean && cp .env.example .env && npm ci && npx playwright install chromium && npm test` — Expected: all tests pass. (Uses the same Docker MySQL, which must be up.)
- [ ] **Step 4: Verify the failure messages.** `docker compose stop db` then `npm test` — Expected: setup fails within about 30 s with the single line `MySQL not reachable at 127.0.0.1:3307 — is \`npm run db:up\` running?`. Start it again with `npm run db:up`.
- [ ] **Step 5: Docs.** Update README and write `learning-log/phase-1/session-4.md` (what the three folders hold, the locator rule, how isolation works, the evidence from steps 2–4).
- [ ] **Step 6: Commit** `docs: playwright suite readme and learning log`

---

## Self-review notes

- Spec coverage: "one POM and three tests" → three POMs and 10 tests (Tasks 1–4); "`npm test` passes from a clean clone" → Task 5 step 3; "global setup resets the database so runs don't depend on each other" → Task 1 (`prepareDatabase`, step 7 proof) and Task 5 step 2. Your layout request → File Structure and Task 1.
- Names checked across tasks: `loadE2eEnv`, `e2eEnv`, `prepareDatabase`, `globalSetup`, `seedDb(db, opts)`, `PatientsPage`, `BookingPage`, `IntakePage`, `IntakeData`, `TID`, `patientRowId`, `intakeErrorId`.
- Out of scope (session 5): `CLAUDE.md`, ESLint with `eslint-plugin-playwright` and the `no-raw-locators` rule, the pre-commit hook.
- Open decisions for you: (1) the plan uses **one worker and no parallelism** because every test shares one database; say so if you want per-worker databases later. (2) The plan has **10 tests**, more than the spec's minimum of three; Tasks 2–4 each add the negative-path tests from the Review Focus, and you can drop them without affecting the structure.
