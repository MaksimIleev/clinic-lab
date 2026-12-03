import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { seedDb } from '../scripts/seed.js';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db/pool.js';
import { count, testDb } from './helpers.js';
import type { Visit } from '../../server/src/domain/types.js'

const app = createApp({ pool: createPool(testDb) });
const book = (body: object) => request(app).post('/api/appointments').send(body);

beforeEach(async () => {
  await seedDb(testDb);
});

test('books an appointment and returns it with status scheduled', async () => {
  const res = await book({ patientId: 8, scheduledAt: '2031-05-04T09:30', reason: 'Checkup' });
  expect(res.status).toBe(201);
  expect(res.body.appointment).toMatchObject({
    patientId: 8,
    scheduledAt: '2031-05-04 09:30:00',
    reason: 'Checkup',
    status: 'scheduled',
  });
  expect(await count(testDb, 'appointments')).toBe(28);
});

test('empty reason is stored as NULL', async () => {
  const res = await book({ patientId: 8, scheduledAt: '2031-05-04T09:30', reason: '' });
  expect(res.status).toBe(201);
  expect(res.body.appointment.reason).toBeNull();
});

test('rejects a time in the past', async () => {
  const res = await book({ patientId: 8, scheduledAt: '2020-01-01T09:00' });
  expect(res.status).toBe(400);
  expect(res.body.fields).toHaveProperty('scheduledAt');
  expect(await count(testDb, 'appointments')).toBe(27);
});

test('rejects an unparseable time', async () => {
  for (const scheduledAt of ['tomorrow', '2031-02-30T10:00']) {
    const res = await book({ patientId: 8, scheduledAt });
    expect(res.status).toBe(400);
    expect(res.body.fields).toHaveProperty('scheduledAt');
  }
});

test('rejects a reason over 255 characters', async () => {
  const res = await book({ patientId: 8, scheduledAt: '2031-05-04T09:30', reason: 'x'.repeat(256) });
  expect(res.status).toBe(400);
  expect(res.body.fields).toHaveProperty('reason');
});

test('unknown patient gives 404', async () => {
  const res = await book({ patientId: 999, scheduledAt: '2031-05-04T09:30' });
  expect(res.status).toBe(404);
  expect(res.body).toEqual({ error: 'Patient not found' });
});

test('booking the same patient at the same time twice gives 409', async () => {
  expect((await book({ patientId: 8, scheduledAt: '2031-05-04T09:30' })).status).toBe(201);
  const again = await book({ patientId: 8, scheduledAt: '2031-05-04T09:30' });
  expect(again.status).toBe(409);
  expect(again.body).toEqual({ error: 'Patient already has an appointment at that time' });
  expect(await count(testDb, 'appointments')).toBe(28);
});

test('GET /appointments?status=scheduled', async () => {
  const res = await request(app).get('/api/appointments?status=scheduled')
  expect(res.status).toBe(200);
  expect(res.body).toHaveProperty('appointments');
  expect(res.body.appointments.length).toBe(6);
  const appointments = res.body.appointments;
  for (let i = 0; i < appointments.length; i++) {
    expect(appointments[i].status).toEqual('scheduled')
  }
});

test('GET /appointments?status=scheduled&status=completed', async () => {
  const res = await request(app).get('/api/appointments?status=scheduled&status=completed')
  expect(res.status).toBe(200);
  expect(res.body).toHaveProperty('appointments');
  const appointments = res.body['appointments'];
  expect(appointments).toHaveLength(18);
});

test('GET /appointments?status={invalid}', async () => {
  const res = await request(app).get('/api/appointments?status=invalidStatus')
  expect(res.status).toBe(400);
  expect(res.body).toEqual({ error: "Invalid status: 'invalidStatus'. Allowed statuses: scheduled, completed, cancelled, no_show"})
});

test('GET /appointments?status= should return all', async () => {
  const res = await request(app).get('/api/appointments?status=')
  expect(res.status).toBe(200);
  expect(res.body['appointments']).toHaveLength(27)
});

test('GET /appointments should return all', async () => {
  const res = await request(app).get('/api/appointments')
  expect(res.status).toBe(200);
  expect(res.body['appointments']).toHaveLength(27)
});