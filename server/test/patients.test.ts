import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { seedDb } from '../scripts/seed.js';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db/pool.js';
import { testDb } from './helpers.js';

const app = createApp({ pool: createPool(testDb) });
const names = (body: { patients: { firstName: string; lastName: string }[] }) =>
  body.patients.map((p) => `${p.firstName} ${p.lastName}`);

beforeEach(async () => {
  await seedDb(testDb);
});

test('GET /api/patients lists all 20 seeded patients with appointment counts', async () => {
  const res = await request(app).get('/api/patients');
  expect(res.status).toBe(200);
  expect(res.body.patients).toHaveLength(20);
  const byName = (first: string) => res.body.patients.find((p: { firstName: string }) => p.firstName === first);
  expect(byName('Ann').appointmentCount).toBe(2);
  expect(byName('Olga').appointmentCount).toBe(0);
});

test('q finds a patient by name fragment', async () => {
  const res = await request(app).get('/api/patients').query({ q: 'becker' });
  expect(names(res.body)).toEqual(['Ann Becker']);
});

test('q handles an apostrophe', async () => {
  const res = await request(app).get('/api/patients').query({ q: "O'Brien" });
  expect(names(res.body)).toEqual(["Sean O'Brien"]);
});

test('q handles non-ASCII', async () => {
  const res = await request(app).get('/api/patients').query({ q: '李' });
  expect(names(res.body)).toEqual(['Zoë Ñúñez 李 🩺']);
});

test('q treats % as a literal, not a wildcard', async () => {
  const res = await request(app).get('/api/patients').query({ q: '%' });
  expect(res.status).toBe(200);
  expect(res.body.patients).toEqual([]);
});

test('dateOfBirth is a YYYY-MM-DD string', async () => {
  const res = await request(app).get('/api/patients').query({ q: 'becker' });
  expect(res.body.patients[0]).toMatchObject({ dateOfBirth: '1985-03-12', email: 'ann.becker@example.test', phone: '+1-555-0101' });
});

test('database down returns JSON 500', async () => {
  const down = createApp({ pool: createPool({ ...testDb, port: 3999 }) });
  const res = await request(down).get('/api/patients');
  expect(res.status).toBe(500);
  expect(res.body).toEqual({ error: 'Internal error' });
});
