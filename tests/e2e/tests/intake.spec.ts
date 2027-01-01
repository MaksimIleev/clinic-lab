import { expect, test } from '../fixtures';
import { STAFF } from '../helpers/auth';
import type { IntakeData } from '../pages/IntakePage';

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

test('submitting an empty form lists the five required fields', async ({ intakePage: intake }) => {
  await intake.goto();
  await intake.submit();
  for (const field of ['firstName', 'lastName', 'dateOfBirth', 'sex', 'consentTreatment'] as const) {
    await expect(intake.fieldErrors[field], field).toBeVisible();
  }
});

test('a complete intake registers the patient, who is then searchable', async ({ intakePage: intake, patientsPage: patients, loginPage }) => {
  await intake.goto();
  await intake.fill(complete);
  await intake.submit();
  await expect(intake.success).toContainText('registered');

  await patients.goto();
  await loginPage.login(STAFF.doctor.email, STAFF.doctor.password);
  await patients.search("D'Arcy 李");
  await expect(patients.rows).toHaveCount(1);
});

test('reusing an email shows the duplicate message under the email field', async ({ intakePage: intake }) => {
  await intake.goto();
  await intake.fill({ ...complete, email: 'ann.becker@example.test' });
  await intake.submit();
  await expect(intake.fieldErrors.email).toContainText('already exists');
});
