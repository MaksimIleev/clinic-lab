import mysql, { type RowDataPacket } from 'mysql2/promise';
import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { seedDb } from '../scripts/seed.js';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db/pool.js';
import { count, testDb } from './helpers.js';

const app = createApp({ pool: createPool(testDb) });
const submit = (body: object) => request(app).post('/api/intake').send(body);

const valid = {
  firstName: 'Mia',
  lastName: 'Novak',
  dateOfBirth: '1990-04-02',
  sex: 'female',
  email: 'mia.novak@example.test',
  phone: '+1-555-0199',
  addressLine: '12 Fake Street',
  city: 'Faketown',
  postalCode: '12345',
  insuranceProvider: 'demo_mutual',
  allergies: 'Penicillin',
  consentTreatment: true,
};

async function rows(sql: string): Promise<RowDataPacket[]> {
  const conn = await mysql.createConnection({ ...testDb, charset: 'utf8mb4' });
  try {
    const [r] = await conn.query<RowDataPacket[]>(sql);
    return r;
  } finally {
    await conn.end();
  }
}

beforeEach(async () => {
  await seedDb(testDb);
});

test('valid intake creates a patient and an intake_forms row', async () => {
  const res = await submit(valid);
  expect(res.status).toBe(201);
  expect(await count(testDb, 'patients')).toBe(21);
  expect(await count(testDb, 'intake_forms')).toBe(1);
  const [p] = await rows(`SELECT * FROM patients WHERE id = ${res.body.patientId}`);
  expect(p).toMatchObject({ first_name: 'Mia', last_name: 'Novak', email: 'mia.novak@example.test', phone: '+1-555-0199' });
  const [i] = await rows(`SELECT * FROM intake_forms WHERE id = ${res.body.intakeId}`);
  expect(i).toMatchObject({
    patient_id: res.body.patientId,
    sex: 'female',
    address_line: '12 Fake Street',
    city: 'Faketown',
    postal_code: '12345',
    insurance_provider: 'demo_mutual',
    allergies: 'Penicillin',
    consent_treatment: 1,
  });
});

test('non-ASCII and apostrophe names round-trip', async () => {
  const res = await submit({ ...valid, firstName: 'Zoë', lastName: "D'Arcy 李", email: 'darcy@example.test' });
  expect(res.status).toBe(201);
  const [p] = await rows(`SELECT first_name, last_name FROM patients WHERE id = ${res.body.patientId}`);
  expect(p).toEqual({ first_name: 'Zoë', last_name: "D'Arcy 李" });
});

test('optional fields left empty are stored as NULL', async () => {
  const res = await submit({ firstName: 'Min', lastName: 'Imal', dateOfBirth: '2000-01-01', sex: 'other', email: '', phone: '', allergies: '', consentTreatment: true });
  expect(res.status).toBe(201);
  const [p] = await rows(`SELECT email, phone FROM patients WHERE id = ${res.body.patientId}`);
  expect(p).toEqual({ email: null, phone: null });
  const [i] = await rows(`SELECT address_line, city, postal_code, insurance_provider, allergies FROM intake_forms WHERE id = ${res.body.intakeId}`);
  expect(Object.values(i)).toEqual([null, null, null, null, null]);
});

test('missing consent is rejected and nothing is inserted', async () => {
  const res = await submit({ ...valid, consentTreatment: false });
  expect(res.status).toBe(400);
  expect(res.body.fields).toHaveProperty('consentTreatment');
  expect(await count(testDb, 'patients')).toBe(20);
  expect(await count(testDb, 'intake_forms')).toBe(0);
});

test('lists every bad field by name', async () => {
  const res = await submit({});
  expect(res.status).toBe(400);
  expect(Object.keys(res.body.fields).sort()).toEqual(['consentTreatment', 'dateOfBirth', 'firstName', 'lastName', 'sex']);
});

test('rejects an impossible date of birth', async () => {
  const res = await submit({ ...valid, dateOfBirth: '2020-02-31' });
  expect(res.status).toBe(400);
  expect(res.body.fields).toHaveProperty('dateOfBirth');
});

test('rejects a 101-character first name', async () => {
  const res = await submit({ ...valid, firstName: 'a'.repeat(101) });
  expect(res.status).toBe(400);
  expect(res.body.fields).toHaveProperty('firstName');
});

test('duplicate email gives 409 and leaves no orphan patient', async () => {
  const res = await submit({ ...valid, email: 'ann.becker@example.test' });
  expect(res.status).toBe(409);
  expect(res.body.fields.email).toBe('A patient with this email already exists');
  expect(res.body.error).toBe('A patient with this email already exists');
  expect(await count(testDb, 'patients')).toBe(20);
  expect(await count(testDb, 'intake_forms')).toBe(0);
});
