---
name: write-e2e-spec
description: Write or change a Playwright spec in tests/e2e for a ClinicLab screen, following the page-object and data-testid rules. Use when asked to add, fix or extend an end-to-end test.
argument-hint: "<screen or behaviour to test>"
---

Write a Playwright end-to-end test for: $ARGUMENTS

1. Read `CLAUDE.md` and the page object for the screen in `tests/e2e/pages/`. If none exists, create one there.
2. Locators live in the page object only, and only as `page.getByTestId('...')`. No `page.locator`, CSS, XPath, `getByRole` or `getByText`. If the element has no `data-testid`, add one in `client/` (unique, kebab-case) instead of reaching for another locator.
3. Import `test` and `expect` from `tests/e2e/fixtures.ts` and take page objects as fixtures (`async ({ patientsPage }) => ...`). For a new page object, add a fixture there.
4. Assertions live in the spec (`tests/e2e/tests/*.spec.ts`), never in the page object.
5. No `waitForTimeout` and no retries. Wait on something observable: an `expect(...)` on a locator, `page.waitForResponse`, or a `page.route` you control.
6. The suite shares one seeded database (`faker.seed(42)`, see `fixtures/expected.md`). Use known seeded values, or create the data the test needs inside the test.
7. Before you finish, run `npm run lint` and `npm run typecheck`, then ask before running the spec (it resets the database).
