import type { Express } from 'express';
import mysql from 'mysql2/promise';
import request from 'supertest';
import { loadConfig, type DbConfig } from '../src/config.js';

// Test DB = the disposable clinic_lab database from .env (loaded by vitest.config.ts). Tests wipe it.
export const testDb: DbConfig = loadConfig().db;

// Valid local DbConfig with overrides, for tests that never connect.
export function cfg(overrides: Partial<DbConfig> = {}): DbConfig {
  return { host: '127.0.0.1', port: 3307, database: 'clinic_lab', user: 'clinic', password: 'x', ...overrides };
}

async function withConnection<T>(db: DbConfig, fn: (conn: mysql.Connection) => Promise<T>): Promise<T> {
  const conn = await mysql.createConnection({ ...db, charset: 'utf8mb4' });
  try {
    return await fn(conn);
  } finally {
    await conn.end();
  }
}

export function insertPatient(db: DbConfig, firstName: string): Promise<number> {
  return withConnection(db, async (conn) => {
    const [result] = await conn.execute<mysql.ResultSetHeader>(
      'INSERT INTO patients (first_name, last_name, date_of_birth) VALUES (?, ?, ?)',
      [firstName, 'Testperson', '1990-01-01'],
    );
    return result.insertId;
  });
}

export function insertAppointment(db: DbConfig, a: { patientId: number }): Promise<number> {
  return withConnection(db, async (conn) => {
    const [result] = await conn.execute<mysql.ResultSetHeader>(
      'INSERT INTO appointments (patient_id, scheduled_at) VALUES (?, ?)',
      [a.patientId, '2030-01-01 09:00:00'],
    );
    return result.insertId;
  });
}

export function insertIntake(db: DbConfig, a: { patientId: number }): Promise<number> {
  return withConnection(db, async (conn) => {
    const [result] = await conn.execute<mysql.ResultSetHeader>(
      "INSERT INTO intake_forms (patient_id, sex, consent_treatment) VALUES (?, 'other', 1)",
      [a.patientId],
    );
    return result.insertId;
  });
}

export function count(db: DbConfig, table: string): Promise<number> {
  return withConnection(db, async (conn) => {
    const [rows] = await conn.query<mysql.RowDataPacket[]>('SELECT COUNT(*) AS n FROM ??', [table]);
    return Number(rows[0].n);
  });
}

export function firstName(db: DbConfig): Promise<string> {
  return withConnection(db, async (conn) => {
    const [rows] = await conn.query<mysql.RowDataPacket[]>('SELECT first_name FROM patients ORDER BY id LIMIT 1');
    return rows[0].first_name as string;
  });
}

// Seeded staff users (server/scripts/seed.ts), one per role. Fake accounts, local test data only.
const STAFF = {
  doctor: { email: 'doctor1@example.com', password: 'test-password1' },
  front_desk: { email: 'desk1@example.com', password: 'test-password3' },
};

// Logs in through the real POST /api/login and returns the session token. Seed the database first.
export async function tokenFor(app: Express, role: keyof typeof STAFF): Promise<string> {
  const res = await request(app).post('/api/login').send(STAFF[role]);
  if (res.status !== 200) throw new Error(`Login as ${role} failed with status ${res.status}`);
  return res.body.token as string;
}
