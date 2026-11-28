// Minimal versioned-migration runner for clinic-lab (study scaffold, modelled on Flyway's rules).
// - Files: db/migrations/V<version>__<description>.sql, applied in version order, each exactly once.
// - History: the schema_history table (Flyway calls this the "schema history table") stores version + checksum.
// - Validate before migrate: an applied file whose checksum changed, or that disappeared, stops the run.
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import type { RowDataPacket } from 'mysql2/promise';
import type { DbConfig } from '../config.js';
import { assertLocalTarget } from './guard.js';
import { connectWithRetry } from './reset.js';

const DEFAULT_DIR = new URL('../../../db/migrations/', import.meta.url);
const FILE_NAME = /^V(\d+)__(\w+)\.sql$/; // V1__baseline.sql -> version 1, description "baseline"

export type Migration = { version: number; description: string; file: string; checksum: string; sql: string };
export type MigrateResult = { applied: number[]; alreadyApplied: number[] };

// Reads and sorts the migration files. Pure: no database.
export async function loadMigrations(dir: URL = DEFAULT_DIR): Promise<Migration[]> {
  const out: Migration[] = [];
  for (const file of await readdir(dir)) {
    const m = FILE_NAME.exec(file);
    if (!m) continue; // ignores README.md and anything not named V<n>__<desc>.sql
    const sql = await readFile(new URL(file, dir), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    out.push({ version: Number(m[1]), description: m[2], file, checksum, sql });
  }
  out.sort((a, b) => a.version - b.version);
  for (let i = 1; i < out.length; i++) {
    if (out[i].version === out[i - 1].version) throw new Error(`Two migrations share version ${out[i].version}`);
  }
  return out;
}

export async function migrate(db: DbConfig, opts: { dir?: URL; waitMs?: number } = {}): Promise<MigrateResult> {
  assertLocalTarget(db); // same blast-radius guard as db:reset
  const migrations = await loadMigrations(opts.dir);
  const conn = await connectWithRetry(db, opts.waitMs ?? 30_000);
  try {
    await conn.query(`CREATE TABLE IF NOT EXISTS schema_history (
      version INT UNSIGNED PRIMARY KEY,
      description VARCHAR(200) NOT NULL,
      checksum CHAR(64) NOT NULL,
      applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`);
    const [rows] = await conn.query<RowDataPacket[]>('SELECT version, checksum FROM schema_history ORDER BY version');
    const history = new Map(rows.map((r) => [Number(r.version), String(r.checksum)]));

    // 1. Validate: history is append-only. Compare every recorded row with the file on disk.
    for (const [version, recorded] of history) {
      const file = migrations.find((m) => m.version === version);
      if (!file) throw new Error(`V${version} is in schema_history but its file is missing from db/migrations.`);
      if (file.checksum !== recorded) {
        throw new Error(`Checksum mismatch for ${file.file}: it was edited after it was applied. ` +
          `Put the change in a new migration (V${migrations[migrations.length - 1].version + 1}__...).`);
      }
    }

    // 2. Apply what is pending, in order. MySQL DDL causes an implicit commit, so a file cannot be
    //    rolled back as a whole: keep one change per file, and the history row is written only after it succeeds.
    const applied: number[] = [];
    for (const m of migrations) {
      if (history.has(m.version)) continue;
      await conn.query(m.sql);
      await conn.query('INSERT INTO schema_history (version, description, checksum) VALUES (?, ?, ?)', [m.version, m.description, m.checksum]);
      applied.push(m.version);
    }
    return { applied, alreadyApplied: [...history.keys()] };
  } finally {
    await conn.end();
  }
}
