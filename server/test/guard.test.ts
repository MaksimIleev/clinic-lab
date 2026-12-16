import { expect, test } from 'vitest';
import { assertLocalTarget } from '../src/db/guard.js';
import { cfg } from './helpers.js';

test('assertLocalTarget accepts local lab db', () =>
  expect(() => assertLocalTarget(cfg({ host: '127.0.0.1', database: 'clinic_lab' }))).not.toThrow());

test('assertLocalTarget rejects remote host', () =>
  expect(() => assertLocalTarget(cfg({ host: 'db.prod.example.com' }))).toThrow(/db\.prod\.example\.com/));

test('assertLocalTarget rejects non-lab database', () =>
  expect(() => assertLocalTarget(cfg({ database: 'prod_clinic' }))).toThrow(/prod_clinic/));
