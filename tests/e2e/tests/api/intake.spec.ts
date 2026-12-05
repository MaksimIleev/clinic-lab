import { expect, test } from '@playwright/test';

test('duplicate email is refused', async ({ request }) => {
  const body = {
    firstName: 'Test',
    lastName: 'Person',
    dateOfBirth: '1990-01-01',
    sex: 'other',
    email: `test_${Date.now()}@example.com`,
    consentTreatment: true,
  };
  // first POST: assert it created the patient
  const patient1 = await request.post('/api/intake', { data: body });
  expect(patient1.status()).toBe(201);

  // second POST: assert it is refused, status and body
  const patient2 = await request.post('/api/intake', { data: body });
  expect(patient2.status()).toBe(409);
  expect(await patient2.json()).toEqual({
    error: 'A patient with this email already exists',
    fields: { email: 'A patient with this email already exists' }
  })
});