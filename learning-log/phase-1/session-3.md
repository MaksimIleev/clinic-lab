# Session 3 — the app (patient list, booking, 12-field intake)

**Built:** `GET /api/patients?q=`, `POST /api/appointments`, `POST /api/intake`, and three client views (`#/patients`, `#/book`, `#/intake`). New table `intake_forms`; the intake form creates the `patients` row and the `intake_forms` row in one transaction.

**Rule:** every interactive element has a `data-testid`, all values are unique, and they are written directly in the views. `client/test/testids.test.tsx` renders the views and fails if one is missing or duplicated. The intake form has 12 fields (the sex radio group counts as one, with four ids).

**Evidence:** `npx vitest run` (51 tests), plus a browser pass on 2026-11-01: 20 rows, `李` finds 1, `%` finds none, booking works then rejects a duplicate and a past time, the empty intake form lists 5 required fields, a full submit creates patient #21, and a repeat email shows the 409 message.

**Not checked in a browser:** the "database stopped" screen (covered by the API test that expects a JSON 500).
