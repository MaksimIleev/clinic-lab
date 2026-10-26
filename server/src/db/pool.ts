import mysql, { type Pool } from 'mysql2/promise';
import type { DbConfig } from '../config.js';

export function createPool(db: DbConfig): Pool {
  return mysql.createPool({ ...db, charset: 'utf8mb4', connectTimeout: 2_000 });
}

// True if the database answers a trivial query. Never throws.
export async function pingDb(pool: Pool): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}
