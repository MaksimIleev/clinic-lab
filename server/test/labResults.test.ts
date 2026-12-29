import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { seedDb } from '../scripts/seed.js';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db/pool.js';
import { testDb } from './helpers.js';

const app = createApp({ pool: createPool(testDb) });

let token = '';
beforeEach(async () => {
  await seedDb(testDb);
  token = await login('doctor1@example.com', 'test-password1');
  expect(token).toBeDefined();
  expect(token).not.toBeNull();
});

async function login(email: string, password: string ): Promise<string> {
 const login = await request(app).post('/api/login').send( {
    email,
    password
  });
  return login.body.token;
}

test('patient 1 has two final results, values as JSON numbers', async () => {
  const res = await request(app).get('/api/patients/1/lab-results').set({
    'Authorization': `Bearer ${token}`
  });
  expect(res.status).toBe(200);
  expect(res.body.labResults).toEqual([
    { id: 1, visitId: 1, testName: 'Hemoglobin A1c', value: 5.4, unit: '%', status: 'final' },
    { id: 2, visitId: 1, testName: 'LDL cholesterol', value: 128, unit: 'mg/dL', status: 'final' },
  ]);
});

test('a pending result has a null value', async () => {
  const res = await request(app).get('/api/patients/4/lab-results').set({
    'Authorization': `Bearer ${token}`
  });
  expect(res.body.labResults).toHaveLength(3);
  expect(res.body.labResults[1]).toMatchObject({ testName: 'Ferritin', value: null, status: 'pending' });
});

test('a patient with no results gets 200 and an empty list', async () => {
  const res = await request(app).get('/api/patients/8/lab-results').set({
    'Authorization': `Bearer ${token}`
  });
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ labResults: [] });
});

test('unknown patient is 404, malformed id is 400', async () => {
  expect((await request(app).get('/api/patients/9999/lab-results').set({
    'Authorization': `Bearer ${token}`
  })).status).toBe(404);

  expect((await request(app).get('/api/patients/1abc/lab-results').set({
    'Authorization': `Bearer ${token}`
  })).status).toBe(400);
});
