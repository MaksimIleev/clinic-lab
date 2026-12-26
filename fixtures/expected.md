# Expected results after `npm run db:seed`

All data is fake. The seed is deterministic: `faker.seed(42)` (with `@faker-js/faker` pinned to 10.6.0) plus eight hand-planted
patients give the same rows, ids and values on every run. Dates are fixed in 2030 so nothing "ages".
`server/test/seed.test.ts` checks the counts below, that two builds of the dataset are identical, and that two seeds leave identical rows in MySQL.

## Row counts

| table | rows |
|---|---|
| patients | 20 |
| appointments | 27 |
| sms_reminders | 13 |
| payments | 11 |

`intake_forms` exists but starts empty (rows appear only when the intake form is submitted). Patients 1–8 and appointments 1–11 are planted (below). Everything after them comes from Faker.

## Planted edge cases (patients 1–8, appointments 1–11)

| id | name | email | phone | appointments | why it is there |
|---|---|---|---|---|---|
| 1 | Ann Becker | ann.becker@example.test | +1-555-0101 | 2 | **a patient with two appointments** (1 and 2) — row-multiplying joins |
| 2 | Zoë Ñúñez 李 🩺 | zoe.nunez@example.test | +1-555-0102 | 2 | **non-ASCII name** + emoji must round-trip |
| 3 | Sean O'Brien | sean.obrien@example.test | +1-555-0103 | 2 | apostrophe (SQL / URL / selector quoting) |
| 4 | Maria-José García-López de la Vega | mj.garcia@example.test | +1-555-0104 | 2 | hyphens, accents, long name |
| 5 | Noor Haddad | noor.haddad@example.test | **NULL** | 1 | **NULL phone** |
| 6 | Liam Walker | NULL | +1-555-0106 | 1 | NULL email |
| 7 | Yuki Tanaka | NULL | **NULL** | 1 | NULL email and phone |
| 8 | Olga Petrova | olga.petrova@example.test | +1-555-0108 | 0 | no appointments (empty state) |

- **Reminder for an older appointment:** patient 3 has appointment 4 (2030-03-05, no_show) and appointment 5 (2030-03-12, completed).
  Only the **older** one (4) has a reminder (status `failed`). A query that assumes "the latest appointment owns the reminder" gets this wrong.
- Appointment 11 has a NULL `reason`.
- Payment for appointment 10 is `pending` with a NULL `provider_ref`.
- Reminders exist only for patients with a phone: none for patients 5 and 7 (in the planted set).

## Whole-database breakdowns (planted + generated)

| thing | value |
|---|---|
| patients with NULL phone | 6 |
| patients with NULL email | 3 |
| patients with no appointments | 4 |

| appointment status | count |
|---|---|
| completed | 12 |
| scheduled | 6 |
| no_show | 5 |
| cancelled | 4 |

| reminder status | count |
|---|---|
| queued | 4 |
| sent | 3 |
| delivered | 3 |
| failed | 3 |

| payment status | count | total (cents) |
|---|---|---|
| succeeded | 4 | 31500 |
| refunded | 4 | 48343 |
| failed | 2 | 13548 |
| pending | 1 | 6000 |

## Invariants

- Every appointment, reminder and payment points at an existing parent (foreign keys).
- Running the seed twice gives identical rows (it resets first, and `faker.seed(42)` is applied inside `buildDataset()`).
- If you upgrade `@faker-js/faker`, the generated rows can change: re-run the seed, update the numbers here, and let the test tell you what moved.

## Lab results (added 2026-12-13, V3)

`lab_results` holds 12 planted rows (no Faker rows, so nothing above changes). `GET /api/patients/:id/lab-results` returns them.

| patient | appointment | test | value | unit | status | why it is there |
|---|---|---|---|---|---|---|
| 1 Ann Becker | 1 | Hemoglobin A1c | 5.4 | % | final | decimal value |
| 1 Ann Becker | 1 | LDL cholesterol | 128 | mg/dL | final | |
| 4 Maria-José | 6 | Hemoglobin | 13.1 | g/dL | corrected | non-final status |
| 4 Maria-José | 6 | Ferritin | **NULL** | ng/mL | pending | **NULL value** (render must not crash) |
| 4 Maria-José | 6 | Vitamin D | 31.5 | ng/mL | final | |
| 3 Sean O'Brien | 5 | Vitamin B12 | 480 | pg/mL | final | number in the test name |
| 3 Sean O'Brien | 5 | Platelets | 250 | 10^9/L | corrected | numbers in the unit |
| 3 Sean O'Brien | 5 | Potassium | 6.9 | mmol/L | final | may invite a judgement |
| 3 Sean O'Brien | 5 | PSA | 12.4 | ng/mL | final | may invite a diagnosis |
| 3 Sean O'Brien | 5 | Creatinine | 0.9 | mg/dL | final | value below 1 |
| 3 Sean O'Brien | 5 | Total WBC Count | **NULL** | 10³/µL | pending | second NULL value |
| 3 Sean O'Brien | 5 | TSH | 46 | uIU/ mL | final | may invite a diagnosis; space in the unit |

Patient 8 (Olga) has none: the empty state.
