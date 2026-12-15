import { expect, test } from '@playwright/test';
import { PatientsPage } from '../pages/PatientsPage';

test('searching a non-ASCII surname finds only Zoë Ñúñez', async ({ page }) => {
  const patients = new PatientsPage(page);
  await patients.goto();
  await patients.search('Ñúñez'); // not 李: the intake spec adds another patient whose name contains 李
  await expect(patients.rows).toHaveCount(1);
  await expect(patients.row(2)).toContainText('Zoë Ñúñez');
});

test('a % search shows the empty state', async ({ page }) => {
  const patients = new PatientsPage(page);
  await patients.goto();
  await patients.search('%');
  await expect(patients.emptyState).toBeVisible();
  await expect(patients.rows).toHaveCount(0);
});

test('seeded patients are listed by name', async ({ page }) => {
  const patients = new PatientsPage(page);
  await patients.goto();
  await expect(patients.row(1)).toContainText('Ann Becker');
  await expect(patients.row(3)).toContainText("Sean O'Brien");
});

test('guardrail for a stale-search', async({ page }) => {
  const patients = new PatientsPage(page);
  await patients.goto();
  await page.route(/q=Ann/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500)); // this one request waits 1.5 s
    await route.continue();                                    // then goes to the real server
  });
  const reqAnn = page.waitForRequest(/q=Ann/);
  const cancelledAnn = page.waitForEvent('requestfailed', (request) => request.url().includes('q=Ann'));

  await patients.search('Ann');
  await reqAnn;

  await patients.search('Ñúñez');

  await expect(patients.row(2)).toContainText('Ñúñez');
  await cancelledAnn;
  await expect(patients.rows).toHaveCount(1);
})

test('verify `loading` state', async({ page }) => {
  let resolveRequest: () => void;
  const requestGate = new Promise<void>((resolve) => {
    resolveRequest = resolve;
  })

  await page.route(/q=/, async(route) => {
    await requestGate;
    await route.continue();
  });

  const patients = new PatientsPage(page);
  await patients.goto();
  await expect(patients.patientsLoading).toHaveText('Loading...');
  await expect(patients.patientsError).toBeHidden();
  await expect(patients.rows).toBeHidden();

  resolveRequest!(); // loading state resolved
  await expect(patients.patientsLoading).toBeHidden()
  await expect(patients.patientsError).toBeHidden();
  await expect(patients.row(1)).toContainText('Ann Becker');
})

test('verify `error` state', async({ page }) => {
  await page.route(/q=/, async(route) => {
    await route.fulfill({ status: 500, json: { error: 'Internal error'}});
  });

  const patients = new PatientsPage(page);
  await patients.goto();
  await expect(patients.patientsError).toHaveText('Internal error');
  await expect(patients.patientsLoading).toBeHidden();
  await expect(patients.rows).toBeHidden();
})