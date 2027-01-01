import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { seedDb } from '../scripts/seed.js';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db/pool.js';
import { testDb, tokenFor } from './helpers.js';
import type { PatientListResponse } from '../src/domain/types.js';

const app = createApp({ pool: createPool(testDb) });
const names = (body: { patients: { firstName: string; lastName: string }[] }) =>
  body.patients.map((p) => `${p.firstName} ${p.lastName}`);

let token: string;

beforeEach(async () => {
  await seedDb(testDb);
  token = await tokenFor(app, 'doctor')
});

test('GET /api/patients lists all 20 seeded patients with appointment counts', async () => {
  const res = await request(app).get('/api/patients').set({ Authorization: `Bearer ${token}` });
  expect(res.status).toBe(200);
  const resBody = (res.body) as PatientListResponse
  expect(resBody.patients).toHaveLength(20);
  const byName = (first: string) => resBody.patients.filter((p) => p.firstName === first)[0];
  expect(byName('Ann').appointmentCount).toBe(2);
  expect(byName('Olga').appointmentCount).toBe(0);
});

test('q finds a patient by name fragment', async () => {
  const res = await request(app).get('/api/patients').set({ Authorization: `Bearer ${token}` }).query({ q: 'becker' });
  expect(names(res.body)).toEqual(['Ann Becker']);
});

test('q handles an apostrophe', async () => {
  const res = await request(app).get('/api/patients').set({ Authorization: `Bearer ${token}` }).query({ q: "O'Brien" });
  expect(names(res.body)).toEqual(["Sean O'Brien"]);
});

test('q handles non-ASCII', async () => {
  const res = await request(app).get('/api/patients').set({ Authorization: `Bearer ${token}` }).query({ q: '李' });
  expect(names(res.body)).toEqual(['Zoë Ñúñez 李 🩺']);
});

test('q treats % as a literal, not a wildcard', async () => {
  const res = await request(app).get('/api/patients').set({ Authorization: `Bearer ${token}` }).query({ q: '%' });
  expect(res.status).toBe(200);
  expect(res.body.patients).toEqual([]);
});

test('dateOfBirth is a YYYY-MM-DD string', async () => {
  const res = await request(app).get('/api/patients').set({ Authorization: `Bearer ${token}` }).query({ q: 'becker' });
  expect(res.body.patients[0]).toMatchObject({ dateOfBirth: '1985-03-12', email: 'ann.becker@example.test', phone: '+1-555-0101' });
});

test('database down returns JSON 500', async () => {
  const down = createApp({ pool: createPool({ ...testDb, port: 3999 }) });
  const res = await request(down).get('/api/patients').set({ Authorization: `Bearer ${token}` });
  expect(res.status).toBe(500);
  expect(res.body).toEqual({ error: 'Internal error' });
});

test('GET /api/patients/1 returns Ann Becker', async () => {
  const res = await request(app).get('/api/patients/1').set({ Authorization: `Bearer ${token}` });
  expect(res.status).toBe(200);
  expect(res.body.patient.firstName).toBe('Ann');
});

test('GET /api/patients/9999 returns 404 with an error body', async () => {
  const res = await request(app).get('/api/patients/9999').set({ Authorization: `Bearer ${token}` });
  expect(res.status).toBe(404);
  expect(res.body).toEqual({ error: 'Patient not found' });
});

test('GET /api/patients/1abc returns 400', async () => {
  const res = await request(app).get('/api/patients/1abc').set({ Authorization: `Bearer ${token}` });
  expect(res.status).toBe(400);
  expect(res.body).toEqual({ error: 'Malformed request' });
});

test('GET /api/patients/1e0 returns 400', async () => {
  const res = await request(app).get('/api/patients/1e0').set({ Authorization: `Bearer ${token}` });
  expect(res.status).toBe(400);
  expect(res.body).toEqual({ error: 'Malformed request' });
});

test('GET /api/patients/0x3 returns 400', async () => {
  const res = await request(app).get('/api/patients/0x3').set({ Authorization: `Bearer ${token}` });
  expect(res.status).toBe(400);
  expect(res.body).toEqual({ error: 'Malformed request' });
});

test('GET /api/patients/1/appointments returns Ann\'s 2 appointments', async () => {
  const res = await request(app).get('/api/patients/1/appointments').set({ Authorization: `Bearer ${token}` });
  expect(res.status).toBe(200);
  expect(res.body.appointments).toHaveLength(2);
});

test('GET /api/patients/8/appointments: Olga exists, empty list', async () => {
  const res = await request(app).get('/api/patients/8/appointments').set({ Authorization: `Bearer ${token}` });
  expect(res.status).toBe(200);
  expect(res.body.appointments).toEqual([]);
});

test('GET /api/patients/9999/appointments: 404 with an error body', async () => {
  const res = await request(app).get('/api/patients/9999/appointments').set({ Authorization: `Bearer ${token}` });
  expect(res.status).toBe(404);
  expect(res.body).toEqual({ error: 'Patient not found' });
});

test('GET /api/patients/1e0/appointments: 400', async () => {
  const res = await request(app).get('/api/patients/1e0/appointments').set({ Authorization: `Bearer ${token}` });
  expect(res.status).toBe(400);
});

test('appointment items match the Visit shape', async () => {
  const res = await request(app).get('/api/patients/1/appointments').set({ Authorization: `Bearer ${token}` });
  const first = res.body.appointments[0];
  expect(Object.keys(first).sort()).toEqual(['id', 'patientId', 'reason', 'scheduledAt', 'status']);
  expect(first.scheduledAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
});
