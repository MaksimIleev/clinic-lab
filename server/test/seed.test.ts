import { readFile } from 'node:fs/promises';
import { faker } from '@faker-js/faker';
import mysql, { type RowDataPacket } from 'mysql2/promise';
import { expect, test } from 'vitest';
import { buildDataset, seedDb } from '../scripts/seed.js';
import { testDb } from './helpers.js';

async function query<T extends RowDataPacket>(sql: string): Promise<T[]> {
  const conn = await mysql.createConnection({ ...testDb, charset: 'utf8mb4' });
  try {
    const [rows] = await conn.query<T[]>(sql);
    return rows;
  } finally {
    await conn.end();
  }
}

test('seedDb inserts the counts documented in fixtures/expected.md', async () => {
  const counts = await seedDb(testDb);
  expect(counts).toEqual({ patients: 20, appointments: 27, sms_reminders: 13, payments: 11 });
  const md = await readFile(new URL('../../fixtures/expected.md', import.meta.url), 'utf8');
  for (const [table, n] of Object.entries(counts)) {
    expect(md).toContain(`| ${table} | ${n} |`);
  }
});

test('seedDb is idempotent', async () => {
  await seedDb(testDb);
  const again = await seedDb(testDb);
  expect(again.patients).toBe(20);
});

test('seed plants the edge cases', async () => {
  await seedDb(testDb);
  const [names] = await query<RowDataPacket>("SELECT COUNT(*) AS n FROM patients WHERE last_name = 'Ñúñez 李 🩺'");
  expect(Number(names.n)).toBe(1);
  const [noPhone] = await query<RowDataPacket>('SELECT COUNT(*) AS n FROM patients WHERE phone IS NULL AND id <= 8');
  expect(Number(noPhone.n)).toBe(2);
  const [noAppts] = await query<RowDataPacket>(
    'SELECT COUNT(*) AS n FROM patients p LEFT JOIN appointments a ON a.patient_id = p.id WHERE a.id IS NULL AND p.id <= 8',
  );
  expect(Number(noAppts.n)).toBe(1);
  const statuses = await query<RowDataPacket>('SELECT DISTINCT status FROM appointments WHERE id <= 11');
  expect(statuses.map((r) => r.status).sort()).toEqual(['cancelled', 'completed', 'no_show', 'scheduled']);
});

test('faker.seed(42) builds identical rows on every run', () => {
  const first = buildDataset();
  faker.seed(7); // disturb the global Faker state between runs
  faker.person.firstName();
  expect(buildDataset()).toEqual(first);
});

test('the database holds identical rows after every seed', async () => {
  const dump = async () => {
    const out: unknown[] = [];
    for (const t of ['patients', 'appointments', 'sms_reminders', 'payments']) {
      out.push(await query<RowDataPacket>(`SELECT * FROM ${t} ORDER BY id`));
    }
    return JSON.stringify(out, (k, v) => (k === 'created_at' ? undefined : v));
  };
  await seedDb(testDb);
  const a = await dump();
  await seedDb(testDb);
  expect(await dump()).toBe(a);
});
