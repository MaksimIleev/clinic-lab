import { expect, test } from '@playwright/test';
import { Patient } from '../../../../server/src/domain/types';
import { tokenFor } from '../../helpers/auth';

let doctorToken = '';
let deskToken = '';

test.beforeAll(async({ request }) => {
  doctorToken = await tokenFor(request, 'doctor');
  deskToken = await tokenFor(request, 'front_desk');
})

test('known patient is returned', async ({ request }) => {
  const res = await request.get('/api/patients/1', { headers: { Authorization: `Bearer ${doctorToken}`} });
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

test('get patient - with "front_desk" role', async ({ request }) => {
  const res = await request.get('/api/patients/1', { headers: { Authorization: `Bearer ${deskToken}`} });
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
  const res = await request.get('/api/patients/9999', { headers: { Authorization: `Bearer ${doctorToken}`} });
  // status and body
  expect(res.status()).toBe(404);
  const body = await res.json();
  expect(body).toEqual({ error: 'Patient not found'});
});

/**
 * No auth header - 401 Unauthorized
 * Note: no 403 error, because all roles are allowed for this api
 */
test('get patient - no auth header', async ({ request }) => {
  const res = await request.get('/api/patients/1');
  // status, then the body
  expect(res.status()).toBe(401);
  const body = await res.json();
  expect(body).toEqual({ error: 'Unauthorized' });
});

test('patient with appointments gets them in date order', async ({ request }) => {
  const res = await request.get('/api/patients/1/appointments', { headers: { Authorization: `Bearer ${doctorToken}`} });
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
  const res = await request.get('/api/patients/12/appointments', { headers: { Authorization: `Bearer ${doctorToken}`} });
  expect(res.status()).toBe(200);
  const { appointments } = await res.json();
  expect(appointments.map((a: { id: number }) => a.id)).toEqual([16, 17, 15]);
});

test('patient with no appointments gets an empty list', async ({ request }) => {
  const res = await request.get('/api/patients/8/appointments', { headers: { Authorization: `Bearer ${doctorToken}`} });
  // status and body
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ appointments: []})
});

test('get appointments - no auth header', async ({ request }) => {
  const res = await request.get('/api/patients/1/appointments');
  // status, then the body
  expect(res.status()).toBe(401);
  const body = await res.json();
  expect(body).toEqual({ error: 'Unauthorized' });
});

test('get appointments- with "front_desk" role', async ({ request }) => {
  const res = await request.get('/api/patients/1/appointments', { headers: { Authorization: `Bearer ${deskToken}`} });
  // status and body
  expect(res.status()).toBe(200);
  const json = await res.json();
  expect(json).toEqual({ appointments: [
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

test('get patients - no auth header', async({ request }) => {
  const res = await request.get('/api/patients');
  expect(res.status()).toBe(401);
  const json = await res.json();
  expect(json).toEqual({ error: 'Unauthorized'});
});

test('patient list: empty q returns all, q filters', async ({ request }) => {
  // GET /api/patients and GET /api/patients?q=becker
  // planted rows only; assert something a wrong filter would break
  const res1 = await request.get('/api/patients', { headers: { Authorization: `Bearer ${doctorToken}`}});
  expect(res1.status()).toBe(200);
  const json1 = await res1.json();
  const patiens1 = json1.patients;
  expect(patiens1.length).toBeGreaterThanOrEqual(20);

  const res2 = await request.get('/api/patients?q=', { headers: { Authorization: `Bearer ${doctorToken}`}});
  expect(res2.status()).toBe(200);
  const json2 = await res2.json();
  const patients2 = json2.patients;
  expect(patients2.length).toBeGreaterThanOrEqual(20);

  const res3 = await request.get('/api/patients?q=becker', { headers: { Authorization: `Bearer ${doctorToken}`}});
  expect(res3.status()).toBe(200);
  const json3 = await res3.json();

  const patients3: Patient[] = json3.patients as Patient[];
  expect(patients3.length).toBeGreaterThanOrEqual(1);
  const allMatch = patients3.every((p) => {
    return (
      p.email?.toLocaleLowerCase().includes('becker') ||
      p.firstName.toLowerCase() === 'becker' ||
      p.lastName.toLocaleLowerCase() === 'becker'
    )
  })
  expect(allMatch).toBeTruthy();
});

test('get patients - with "front_desk" role', async ({ request }) => {
  const res = await request.get('/api/patients', { headers: { Authorization: `Bearer ${deskToken}`}});
  expect(res.status()).toBe(200);
  const json = await res.json();
  const patiens = json.patients;
  expect(patiens.length).toBeGreaterThanOrEqual(20);
});