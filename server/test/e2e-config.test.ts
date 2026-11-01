import { expect, test } from 'vitest';
import { loadE2eEnv } from '../../tests/e2e/config/env.js';
import { prepareDatabase } from '../../tests/e2e/config/global-setup.js';
import { count, firstName, insertPatient, testDb } from './helpers.js';

test('loadE2eEnv defaults the base URL to the Vite dev server', () => {
  expect(loadE2eEnv({})).toEqual({ baseURL: 'http://localhost:5173' });
});

test('loadE2eEnv rejects a base URL without a scheme', () => {
  expect(() => loadE2eEnv({ E2E_BASE_URL: 'localhost:5173' })).toThrow(/E2E_BASE_URL/);
});

test('prepareDatabase resets and seeds the lab database', async () => {
  await insertPatient(testDb, 'Junk');
  await prepareDatabase(testDb);
  expect(await count(testDb, 'patients')).toBe(20);
  expect(await firstName(testDb)).not.toBe('Junk');
});

test('prepareDatabase refuses a non-local host before wiping anything', async () => {
  await expect(prepareDatabase({ ...testDb, host: '10.0.0.5' })).rejects.toThrow(/10\.0\.0\.5/);
});

test('prepareDatabase reports an unreachable database in one line', async () => {
  await expect(prepareDatabase({ ...testDb, port: 3999 }, { waitMs: 1000 })).rejects.toThrow(
    /MySQL not reachable at 127\.0\.0\.1:3999/,
  );
});
