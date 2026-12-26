// CLI behind `npm run db:seed`: resets clinic_lab, then loads FAKE data.
// Deterministic on purpose: faker.seed(42) plus fixed planted edge cases, so every run inserts the same rows
// and fixtures/expected.md can document exactly what lands here.
import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { faker } from '@faker-js/faker';
import mysql from 'mysql2/promise';
import { loadConfig, type DbConfig } from '../src/config.js';
import { resetDb } from '../src/db/reset.js';
import { randomBytes, scryptSync } from 'node:crypto';

// Row order = id (the reset restarts AUTO_INCREMENT at 1), so appointments refer to patients by position.
// [first_name, last_name, date_of_birth, email, phone] — emails use the reserved .test TLD, phones the 555-01xx fiction range.
const PLANTED_PATIENTS = [
  ['Ann', 'Becker', '1985-03-12', 'ann.becker@example.test', '+1-555-0101'],
  ['Zoë', 'Ñúñez 李 🩺', '1992-11-02', 'zoe.nunez@example.test', '+1-555-0102'], // non-ASCII round-trip
  ['Sean', "O'Brien", '1978-07-23', 'sean.obrien@example.test', '+1-555-0103'], // apostrophe
  ['Maria-José', 'García-López de la Vega', '2001-01-30', 'mj.garcia@example.test', '+1-555-0104'], // hyphens, long name
  ['Noor', 'Haddad', '1966-05-09', 'noor.haddad@example.test', null], // no phone
  ['Liam', 'Walker', '2015-09-14', null, '+1-555-0106'], // no email (child)
  ['Yuki', 'Tanaka', '1999-12-31', null, null], // neither
  ['Olga', 'Petrova', '1950-02-28', 'olga.petrova@example.test', '+1-555-0108'], // no appointments
] as const;

// [patient position, scheduled_at, reason, status] — fixed future-looking dates so the data never "ages".
const PLANTED_APPOINTMENTS = [
  [1, '2030-03-04 09:00:00', 'Annual checkup', 'completed'],
  [1, '2030-06-10 10:30:00', 'Follow-up', 'scheduled'],
  [2, '2030-03-05 11:00:00', 'Skin check', 'completed'],
  [3, '2030-03-05 14:00:00', 'Flu symptoms', 'no_show'],
  [3, '2030-03-12 14:00:00', 'Flu follow-up', 'completed'],
  [4, '2030-03-06 08:30:00', 'Blood test', 'completed'],
  [4, '2030-04-02 08:30:00', 'Blood test results', 'cancelled'],
  [5, '2030-03-07 13:15:00', 'Dental cleaning', 'completed'],
  [6, '2030-07-01 16:00:00', 'Vaccination', 'scheduled'],
  [7, '2030-03-08 09:45:00', 'Consultation', 'completed'],
  [2, '2030-08-15 12:00:00', null, 'scheduled'], // no reason
] as const;

// [appointment position, status, sent_at] — to_phone and body are derived; only patients with a phone get reminders.
const PLANTED_REMINDERS = [
  [2, 'queued', null],
  [3, 'delivered', '2030-03-04 11:00:00'],
  [4, 'failed', '2030-03-04 14:00:00'],
  [6, 'sent', '2030-03-05 08:30:00'],
  [9, 'queued', null],
  [11, 'sent', '2030-08-14 12:00:00'],
] as const;

// [appointment position, amount_cents, status, provider_ref] — refs are fake Stripe-style ids.
const PLANTED_PAYMENTS = [
  [1, 7500, 'succeeded', 'pi_fake_0001'],
  [3, 12000, 'succeeded', 'pi_fake_0002'],
  [4, 2500, 'failed', 'pi_fake_0003'],
  [5, 4500, 'refunded', 'pi_fake_0004'],
  [6, 3000, 'succeeded', 'pi_fake_0005'],
  [8, 9000, 'succeeded', 'pi_fake_0006'],
  [10, 6000, 'pending', null], // no provider ref yet
] as const;

// [appointment position, test_name, value, unit, status] — planted only (no Faker calls, so generated rows stay identical).
// Patient 1 (appointment 1): two final results. Patient 4 (appointment 6): final, corrected, and a pending one with NULL value.
// Patient 8 has no appointments, so no results: the empty state.
const PLANTED_LAB_RESULTS = [
  [1, 'Hemoglobin A1c', 5.4, '%', 'final'],
  [1, 'LDL cholesterol', 128, 'mg/dL', 'final'],
  [6, 'Hemoglobin', 13.1, 'g/dL', 'corrected'],
  [6, 'Ferritin', null, 'ng/mL', 'pending'], // NULL value while pending
  [6, 'Vitamin D', 31.5, 'ng/mL', 'final'],
  [5, 'Vitamin B12', 480, 'pg/mL', 'final'],
  [5, 'Platelets', 250, '10^9/L', 'corrected'],
  [5, 'Potassium', 6.9, 'mmol/L', 'final'],
  [5, 'PSA', 12.4, 'ng/mL', 'final'],
  [5, 'Creatinine', 0.9, 'mg/dL', 'final'],
  [5, 'Total WBC Count', null, '10³/µL', 'pending'],
  [5, 'TSH', 46, 'uIU/ mL', 'final']
] as const;

const salt1 = randomBytes(16).toString('hex');
const salt2 = randomBytes(16).toString('hex');
const salt3 = randomBytes(16).toString('hex');

const PLANTED_USERS = [
  [1, 'doctor1@example.com', 'doctor', salt1, scryptSync('test-password1', salt1, 64).toString('hex') ],
  [2, 'doctor2@example.com', 'doctor', salt2, scryptSync('test-password2', salt2, 64).toString('hex') ],
  [3, 'desk1@example.com', 'front_desk', salt3, scryptSync('test-password3', salt3, 64).toString('hex') ],
] as const;

export type SeedCounts = { patients: number; appointments: number; sms_reminders: number; payments: number };

export const SEED = 42;
const GENERATED_PATIENTS = 12;
const APPOINTMENT_STATUSES = ['scheduled', 'completed', 'cancelled', 'no_show'] as const;
const PAYMENT_STATUSES = ['pending', 'succeeded', 'failed', 'refunded'] as const;
const REMINDER_STATUSES = ['queued', 'sent', 'delivered', 'failed'] as const;

type Row = (string | number | null)[];
export type Dataset = { patients: Row[]; appointments: Row[]; reminders: Row[]; payments: Row[], users: Row[]; labResults: Row[] };

// MySQL DATETIME text built in UTC, so the rows do not depend on the machine's timezone.
const sqlDateTime = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');

// Pure: no database. Planted edge cases first (ids 1-8), then Faker filler, all from faker.seed(SEED).
export function buildDataset(): Dataset {
  faker.seed(SEED);
  const patients: Row[] = PLANTED_PATIENTS.map((p) => [...p]);
  const appointments: Row[] = PLANTED_APPOINTMENTS.map((a) => [...a]);
  const reminders: Row[] = [];
  const payments: Row[] = PLANTED_PAYMENTS.map((p) => [...p]);
  const users: Row[] = PLANTED_USERS.map((u) => [...u]);
  const labResults: Row[] = PLANTED_LAB_RESULTS.map((l) => [...l]);

  const reminderFor = (apptPos: number, status: string, sentAt: string | null) => {
    const [patientPos, when] = appointments[apptPos - 1] as [number, string];
    return [apptPos, patients[patientPos - 1][4], `Reminder: your clinic visit is on ${when.slice(0, 16)}. Reply C to cancel.`, status, sentAt];
  };
  for (const [apptPos, status, sentAt] of PLANTED_REMINDERS) reminders.push(reminderFor(apptPos, status, sentAt));

  for (let i = 0; i < GENERATED_PATIENTS; i++) {
    const first = faker.person.firstName();
    const last = faker.person.lastName();
    // Index suffix keeps the UNIQUE email column collision-free whatever Faker returns.
    const email = faker.datatype.boolean(0.85) ? `${first}.${last}${i}@example.test`.toLowerCase().replace(/[^a-z0-9.@]/g, '') : null;
    const phone = faker.datatype.boolean(0.85) ? `+1-555-${faker.string.numeric(4)}` : null;
    patients.push([first, last, sqlDateTime(faker.date.birthdate({ min: 1, max: 90, mode: 'age', refDate: '2030-01-01' })).slice(0, 10), email, phone]);
    const patientPos = patients.length;

    const n = faker.number.int({ min: 0, max: 3 });
    for (let j = 0; j < n; j++) {
      const when = sqlDateTime(faker.date.between({ from: '2030-01-01T08:00:00Z', to: '2030-12-31T17:00:00Z' }));
      const status = faker.helpers.arrayElement(APPOINTMENT_STATUSES);
      appointments.push([patientPos, when, faker.helpers.arrayElement(['Checkup', 'Follow-up', 'Consultation', 'Lab work', 'Vaccination']), status]);
      const apptPos = appointments.length;
      if (phone && faker.datatype.boolean(0.5)) {
        const rStatus = faker.helpers.arrayElement(REMINDER_STATUSES);
        reminders.push(reminderFor(apptPos, rStatus, rStatus === 'queued' ? null : when));
      }
      if (status === 'completed' && faker.datatype.boolean(0.7)) {
        const pStatus = faker.helpers.arrayElement(PAYMENT_STATUSES);
        payments.push([apptPos, faker.number.int({ min: 2000, max: 20000 }), pStatus, pStatus === 'pending' ? null : `pi_fake_${faker.string.alphanumeric(8)}`]);
      }
    }
  }
  return { patients, appointments, reminders, payments, users, labResults };
}

// Resets the lab database (refuses non-local targets), inserts the dataset, returns row counts.
export async function seedDb(db: DbConfig, opts: { waitMs?: number } = {}): Promise<SeedCounts> {
  const data = buildDataset();
  await resetDb(db, opts);
  const conn = await mysql.createConnection({ ...db, charset: 'utf8mb4' });
  try {
    await conn.beginTransaction();
    await conn.query('INSERT INTO patients (first_name, last_name, date_of_birth, email, phone) VALUES ?', [data.patients]);
    await conn.query('INSERT INTO appointments (patient_id, scheduled_at, reason, status) VALUES ?', [data.appointments]);
    await conn.query('INSERT INTO sms_reminders (appointment_id, to_phone, body, status, sent_at) VALUES ?', [data.reminders]);
    await conn.query('INSERT INTO payments (appointment_id, amount_cents, status, provider_ref) VALUES ?', [data.payments]);
    await conn.query('INSERT INTO users (id, email, role, password_salt, password_hash) VALUES ?', [data.users]);
    await conn.query('INSERT INTO lab_results (appointment_id, test_name, value, unit, status) VALUES ?', [data.labResults]);
    await conn.commit();

    const counts = {} as SeedCounts;
    for (const table of ['patients', 'appointments', 'sms_reminders', 'payments'] as const) {
      const [rows] = await conn.query<mysql.RowDataPacket[]>('SELECT COUNT(*) AS n FROM ??', [table]);
      counts[table] = Number(rows[0].n);
    }
    return counts;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    await conn.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { db } = loadConfig();
    const c = await seedDb(db);
    console.log(`Seeded ${db.database}: ${c.patients} patients, ${c.appointments} appointments, ${c.sms_reminders} reminders, ${c.payments} payments`);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
