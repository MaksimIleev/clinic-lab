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

test('POST /api/login 200', async () => {
  const res = await request(app)
    .post('/api/login')
    .send({ email: 'doctor1@example.com', password: 'test-password1' });
  expect(res.status).toEqual(200);
  console.log(res.body.token);
  expect(res.body.token).not.toBeNull();
  expect(res.body.token).toHaveLength(32);
});

test('POST /api/login 401', async () => {
  const res = await request(app)
    .post('/api/login')
    .send({ email: 'someRandom@example.com', password: 'someRandomPassword' });
  expect(res.status).toEqual(401);
  expect(res.body.error).toEqual('Unauthorized');
});

test('POST /api/login 400 on invalid email', async () => {
  const res = await request(app)
    .post('/api/login')
    .send({ email: 'invalidEmail@examplecom', password: 'test-password1' });
  expect(res.status).toEqual(400);
  expect(res.body.error).toEqual('Validation failed');
  expect(res.body.fields['email']).toEqual('Invalid email address');
});

test('POST /api/login 400 on missing required param', async () => {
  const res = await request(app)
    .post('/api/login')
    .send({ email: 'doctor1@example.com', password: '' });
  expect(res.status).toEqual(400);
  expect(res.body.error).toEqual('Validation failed');
  expect(res.body.fields['password']).toEqual('Password required');
});

test('POST /api/login 400 pwd has to be a string', async () => {
  const res = await request(app)
    .post('/api/login')
    .send({ email: 'doctor1@example.com', password: 12345 });
  expect(res.status).toEqual(400);
  expect(res.body.error).toEqual('Validation failed');
  expect(res.body.fields['password']).toEqual('password has to be string');
});