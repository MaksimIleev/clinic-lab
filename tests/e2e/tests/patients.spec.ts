import { expect, test } from '@playwright/test';
import { PatientsPage } from '../pages/PatientsPage';

test('searching a non-ASCII surname finds only Zoë Ñúñez', async ({ page }) => {
  const patients = new PatientsPage(page);
  await patients.goto();
  await patients.search('Ñúñez'); // not 李: the intake spec adds another patient whose name contains 李
  await expect(patients.rows()).toHaveCount(1);
  await expect(patients.row(2)).toContainText('Zoë Ñúñez');
});

test('a % search shows the empty state', async ({ page }) => {
  const patients = new PatientsPage(page);
  await patients.goto();
  await patients.search('%');
  await expect(patients.emptyState()).toBeVisible();
  await expect(patients.rows()).toHaveCount(0);
});

test('seeded patients are listed by name', async ({ page }) => {
  const patients = new PatientsPage(page);
  await patients.goto();
  await expect(patients.row(1)).toContainText('Ann Becker');
  await expect(patients.row(3)).toContainText("Sean O'Brien");
});
