import { readFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import mysql, { type Connection, type RowDataPacket } from 'mysql2/promise';
import type { DbConfig } from '../config.js';
import { assertLocalTarget } from './guard.js';

export const LAB_TABLES = ['patients', 'appointments', 'sms_reminders', 'payments', 'intake_forms'] as const;

const DEFAULT_SCHEMA_PATH = new URL('../../../db/schema.sql', import.meta.url);
const RETRY_EVERY_MS = 1_000;

// Drops and recreates the lab schema. Refuses non-local targets before connecting.
export async function resetDb(
  db: DbConfig,
  opts: { schemaPath?: string; waitMs?: number } = {},
): Promise<{ tables: string[]; ms: number }> {
  assertLocalTarget(db);
  const started = Date.now();
  const schema = await readFile(opts.schemaPath ?? DEFAULT_SCHEMA_PATH, 'utf8');
  const conn = await connectWithRetry(db, opts.waitMs ?? 30_000);
  try {
    await conn.query(schema);
    const [rows] = await conn.query<RowDataPacket[]>(
      'SELECT table_name AS name FROM information_schema.tables WHERE table_schema = ?',
      [db.database],
    );
    return { tables: rows.map((r) => r.name as string), ms: Date.now() - started };
  } finally {
    await conn.end();
  }
}

// MySQL needs ~20–40 s on first boot, so keep retrying network-level failures until waitMs.
// Errors the server itself sent (bad password, unknown database) have a sqlState and fail at once.
export async function connectWithRetry(db: DbConfig, waitMs: number): Promise<Connection> {
  const deadline = Date.now() + waitMs;
  for (;;) {
    try {
      return await mysql.createConnection({
        ...db,
        charset: 'utf8mb4',
        multipleStatements: true, // reset only; the app pool keeps this off
        connectTimeout: 2_000,
      });
    } catch (err) {
      if ((err as { sqlState?: string }).sqlState) throw err;
      if (Date.now() + RETRY_EVERY_MS > deadline) {
        throw new Error(`MySQL not reachable at ${db.host}:${db.port} — is \`npm run db:up\` running?`);
      }
      await sleep(RETRY_EVERY_MS);
    }
  }
}
