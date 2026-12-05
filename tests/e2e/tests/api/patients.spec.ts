import { expect, test } from '@playwright/test';

test('known patient is returned', async ({ request }) => {
  const res = await request.get('/api/patients/1');
  // status, then the body
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body).toEqual({
    patient: {
        id: 1,
        firstName: 'Ann',
        lastName: 'Becker',
        dateOfBirth: '1985-03-12',
        email: 'ann.becker@example.test',
        phone: '+1-555-0101'
    }
  });
});

test('unknown patient is 404', async ({ request }) => {
  const res = await request.get('/api/patients/9999');
  // status and body
  expect(res.status()).toBe(404);
  const body = await res.json();
  expect(body).toEqual({ error: 'Patient not found'});
});

test('patient with appointments gets them in date order', async ({ request }) => {
  const res = await request.get('/api/patients/1/appointments');
  // status, then the whole body, from the seed's planted rows
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body).toEqual({ appointments: [
    {
        id: 1,
        patientId: 1,
        reason: 'Annual checkup',
        scheduledAt: '2030-03-04 09:00:00',
        status: 'completed'
    },
    {
        id: 2,
        patientId: 1,
        reason: 'Follow-up',
        scheduledAt: '2030-06-10 10:30:00',
        status: 'scheduled'
    }
  ]})
});

test('appointments come back by date, not by id', async ({ request }) => {
  const res = await request.get('/api/patients/12/appointments');
  expect(res.status()).toBe(200);
  const { appointments } = await res.json();
  expect(appointments.map((a: { id: number }) => a.id)).toEqual([16, 17, 15]);
});

test('patient with no appointments gets an empty list', async ({ request }) => {
  const res = await request.get('/api/patients/8/appointments');
  // status and body
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ appointments: []})
});