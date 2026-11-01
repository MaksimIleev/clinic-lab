import { expect, test } from '@playwright/test';
import { IntakePage, type IntakeData } from '../pages/IntakePage';
import { PatientsPage } from '../pages/PatientsPage';

const complete: IntakeData = {
  firstName: 'Mia',
  lastName: "D'Arcy 李",
  dateOfBirth: '1991-03-04',
  sex: 'female',
  email: 'mia.darcy@example.test',
  phone: '+1-555-0177',
  addressLine: '1 Fake Road',
  city: 'Faketown',
  postalCode: '99999',
  insuranceProvider: 'sample_care',
  allergies: 'None known',
};

test('submitting an empty form lists the five required fields', async ({ page }) => {
  const intake = new IntakePage(page);
  await intake.goto();
  await intake.submit();
  for (const field of ['firstName', 'lastName', 'dateOfBirth', 'sex', 'consentTreatment'] as const) {
    await expect(intake.fieldError(field), field).toBeVisible();
  }
});

test('a complete intake registers the patient, who is then searchable', async ({ page }) => {
  const intake = new IntakePage(page);
  await intake.goto();
  await intake.fill(complete);
  await intake.submit();
  await expect(intake.success()).toContainText('registered');

  const patients = new PatientsPage(page);
  await patients.goto();
  await patients.search('李');
  await expect(patients.rows()).toHaveCount(2); // Zoë (seeded) and Mia
});

test('reusing an email shows the duplicate message under the email field', async ({ page }) => {
  const intake = new IntakePage(page);
  await intake.goto();
  await intake.fill({ ...complete, email: 'ann.becker@example.test' });
  await intake.submit();
  await expect(intake.fieldError('email')).toContainText('already exists');
});
