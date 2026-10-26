import request from 'supertest';
import { expect, test } from 'vitest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db/pool.js';
import { testDb } from './helpers.js';

test('GET /api/health reports db up', async () => {
  const res = await request(createApp({ pool: createPool(testDb) })).get('/api/health');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: 'ok', db: 'up' });
});

test('GET /api/health reports db down with 503', async () => {
  const res = await request(createApp({ pool: createPool({ ...testDb, port: 3999 }) })).get('/api/health');
  expect(res.status).toBe(503);
  expect(res.body).toEqual({ status: 'degraded', db: 'down' });
});

test('unknown /api route returns JSON 404', async () => {
  const res = await request(createApp({ pool: createPool(testDb) })).get('/api/nope');
  expect(res.status).toBe(404);
  expect(res.body).toEqual({ error: 'Not found' });
});
