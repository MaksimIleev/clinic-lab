import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { seedDb } from '../scripts/seed.js';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db/pool.js';
import { testDb } from './helpers.js';

const app = createApp({ pool: createPool(testDb) });

beforeEach(async () => {
  await seedDb(testDb);
});

test('GET /api/admin/visits success', async () => {
  const loginRes = ((await request(app).post('/api/login').send({ email: 'doctor1@example.com', password: 'test-password1'})));
  expect(loginRes.status).toEqual(200);
  expect(loginRes.body.token).toHaveLength(32);

  const res = (await request(app)
    .get('/api/admin/visits')
    .set({'Authorization': `Bearer ${loginRes.body.token}`})
  )
  expect(res.status).toEqual(200);
  expect(res.body).toEqual({ visits: []});
});

test('GET /api/admin/visits no auth header', async () => {
  const res = (await request(app)
    .get('/api/admin/visits')
    .set({'x-role': 'doctor'})
  )
  expect(res.status).toEqual(401);
  expect(res.body.error).toEqual('Unauthorized');
});

test('GET /api/admin/visits made-up auth token', async () => {
  const res = (await request(app)
    .get('/api/admin/visits')
    .set({'Authorization': 'Bearer qwerty'})
  )
  expect(res.status).toEqual(401);
  expect(res.body.error).toEqual('Unauthorized');
});

test('GET /api/admin/visits wrong role', async () => {
  // login
  const loginRes = (await request(app).post('/api/login')
    .send({ email: 'desk1@example.com', 'password': 'test-password3'})
  )
  expect(loginRes.status).toEqual(200);

  const res = (await request(app)
    .get('/api/admin/visits')
    .set({'Authorization': `Bearer ${loginRes.body.token}`})
  )
  expect(res.status).toEqual(403);
  expect(res.body.error).toEqual('Forbidden');
});