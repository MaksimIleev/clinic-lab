import { expect, test } from 'vitest';
import { loadConfig } from '../src/config.js';

test('loadConfig parses a valid env', () => {
  const c = loadConfig({ DB_HOST: '127.0.0.1', DB_PORT: '3307', DB_NAME: 'clinic_lab', DB_USER: 'clinic', DB_PASSWORD: 'x' });
  expect(c).toEqual({ port: 3000, db: { host: '127.0.0.1', port: 3307, database: 'clinic_lab', user: 'clinic', password: 'x' } });
});

test('loadConfig lists missing vars', () => {
  expect(() => loadConfig({ DB_HOST: '127.0.0.1' })).toThrow(/DB_PORT.*DB_NAME.*DB_USER.*DB_PASSWORD/s);
});

test('loadConfig rejects non-numeric DB_PORT', () => {
  expect(() => loadConfig({ DB_HOST: 'h', DB_PORT: 'abc', DB_NAME: 'n', DB_USER: 'u', DB_PASSWORD: 'p' })).toThrow(/DB_PORT/);
});
