import { expect, test } from 'vitest';
import { resetDb } from '../src/db/reset.js';
import mysql from 'mysql2/promise';
import { count, firstName, insertAppointment, insertIntake, insertPatient, testDb } from './helpers.js';

test('resetDb creates exactly the seven lab tables', async () => {
  const r = await resetDb(testDb);
  expect([...r.tables].sort()).toEqual(['appointments', 'intake_forms', 'lab_results', 'patients', 'payments', 'sms_reminders', 'users']);
});

test('resetDb is idempotent and wipes rows', async () => {
  await resetDb(testDb);
  await insertPatient(testDb, 'Ann');
  await resetDb(testDb);
  expect(await count(testDb, 'patients')).toBe(0);
});

test('resetDb finishes in under a minute', async () => {
  expect((await resetDb(testDb)).ms).toBeLessThan(60_000);
});

test('utf8mb4 round-trip', async () => {
  await resetDb(testDb);
  const name = 'Zoë Ñúñez 李 🩺';
  await insertPatient(testDb, name);
  expect(await firstName(testDb)).toBe(name);
});

test('appointments.patient_id is a foreign key', async () => {
  await resetDb(testDb);
  await expect(insertAppointment(testDb, { patientId: 999 })).rejects.toThrow(/foreign key/i);
});

test('resetDb refuses a non-local target before connecting', async () => {
  await expect(resetDb({ ...testDb, host: '10.0.0.5' })).rejects.toThrow(/10\.0\.0\.5/);
});

test('resetDb reports unreachable DB clearly', async () => {
  await expect(resetDb({ ...testDb, port: 3999 }, { waitMs: 1000 })).rejects.toThrow(/not reachable at 127\.0\.0\.1:3999/);
});

test('intake_forms.patient_id is a foreign key', async () => {
  await resetDb(testDb);
  await expect(insertIntake(testDb, { patientId: 999 })).rejects.toThrow(/foreign key/i);
});

test('deleting a patient deletes its intake form', async () => {
  await resetDb(testDb);
  const patientId = await insertPatient(testDb, 'Ann');
  await insertIntake(testDb, { patientId });
  const conn = await mysql.createConnection({ ...testDb, charset: 'utf8mb4' });
  try {
    await conn.execute('DELETE FROM patients WHERE id = ?', [patientId]);
  } finally {
    await conn.end();
  }
  expect(await count(testDb, 'intake_forms')).toBe(0);
});
