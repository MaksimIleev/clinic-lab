import { expect, test } from '../fixtures';
import { STAFF } from '../helpers/auth';

test.beforeEach(async ({ loginPage }) => {
  await loginPage.goto();
  await loginPage.login(STAFF.doctor.email, STAFF.doctor.password);
})

test.describe('patient specs', () => {

  test.beforeEach(async ({ patientsPage }) => {
    await patientsPage.goto();
  });

  test('searching a non-ASCII surname finds only Zoë Ñúñez', async ({ patientsPage }) => {
    await patientsPage.search('Ñúñez'); // not 李: the intake spec adds another patient whose name contains 李
    await expect(patientsPage.rows).toHaveCount(1);
    await expect(patientsPage.row(2)).toContainText('Zoë Ñúñez');
  });

  test('a % search shows the empty state', async ({ patientsPage }) => {
    await patientsPage.search('%');
    await expect(patientsPage.emptyState).toBeVisible();
    await expect(patientsPage.rows).toHaveCount(0);
  });

  test('seeded patients are listed by name', async ({ patientsPage }) => {
    await expect(patientsPage.row(1)).toContainText('Ann Becker');
    await expect(patientsPage.row(3)).toContainText("Sean O'Brien");
  });

});

test('guardrail for a stale-search', async ({ page, patientsPage }) => {
  await page.route(/q=Ann/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500)); // this one request waits 1.5 s
    await route.continue();                                    // then goes to the real server
  });
  const reqAnn = page.waitForRequest(/q=Ann/);
  const cancelledAnn = page.waitForEvent('requestfailed', (request) => request.url().includes('q=Ann'));

  await patientsPage.goto();
  await patientsPage.search('Ann');
  await reqAnn;

  await patientsPage.search('Ñúñez');

  await expect(patientsPage.row(2)).toContainText('Ñúñez');
  await cancelledAnn;
  await expect(patientsPage.rows).toHaveCount(1);
})

test('verify `loading` state', async ({ page, patientsPage }) => {
  let resolveRequest: () => void;
  const requestGate = new Promise<void>((resolve) => {
    resolveRequest = resolve;
  })

  await page.route(/q=/, async (route) => {
    await requestGate;
    await route.continue();
  });

  await patientsPage.goto();
  await expect(patientsPage.patientsLoading).toHaveText('Loading...');
  await expect(patientsPage.patientsError).toBeHidden();
  await expect(patientsPage.rows).toBeHidden();

  resolveRequest!(); // loading state resolved
  await expect(patientsPage.patientsLoading).toBeHidden()
  await expect(patientsPage.patientsError).toBeHidden();
  await expect(patientsPage.row(1)).toContainText('Ann Becker');
})

test('verify `error` state', async ({ page, patientsPage }) => {
  await page.route(/q=/, async (route) => {
    await route.fulfill({ status: 500, json: { error: 'Internal error' } });
  });

  await patientsPage.goto();
  await expect(patientsPage.patientsError).toHaveText('Internal error');
  await expect(patientsPage.patientsLoading).toBeHidden();
  await expect(patientsPage.rows).toBeHidden();
});