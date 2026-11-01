# Session 4 — the Playwright suite

**Layout:** `tests/e2e/pages` (page objects: PatientsPage, BookingPage, IntakePage), `tests/e2e/tests` (specs), `tests/e2e/config` (env.ts, global-setup.ts). `playwright.config.ts` stays in the root.

**Rules:** locators are `getByTestId` only. Each page object declares its locators as `readonly` fields with the test id written literally, so the suite does not import app code. Page objects have no assertions; specs have no locators (even the home page has a `HomePage` object). One worker, no retries.

**Isolation:** global setup runs `seedDb` (reset + `faker.seed(42)` data) before every run. Specs use only planted rows (patients 1, 2, 3, 5, 8) and never assert totals.

**Evidence (2026-11-01):**
- 10 Playwright tests pass; each spec passes alone; two full runs in a row pass.
- A junk patient inserted by hand before `npm test` was gone afterwards (21 → 20 rows).
- `DB_PORT=3999 npm test` stops in ~30 s with `MySQL not reachable at 127.0.0.1:3999 — is npm run db:up running?`.
- A first clone check passed but reused running dev servers, so it did not exercise the `webServer` start-up.
- **Clean-clone proof (2026-11-01, after merge):** cloned `main` (`0f11b0a`) fresh, copied `.env.example` to `.env`, ran `npm ci` and `npm test` with nothing listening on ports 3000/5173. Playwright started `npm run dev` itself, global setup reset and seeded the database, and all 10 specs passed in 10.8 s (exit 0); no servers were left running afterwards.
- `grep -rnE "\.locator\(|xpath|css=" tests/e2e` finds nothing.

**Bug found by the suite itself:** `patients.spec` searched `李` and expected one row, but `intake.spec` (which runs earlier, alphabetically) adds a patient whose name contains `李`. Fixed by searching `Ñúñez` / `D'Arcy 李`. Lesson: a spec that mutates shared data can break a read-only spec that runs after it.
