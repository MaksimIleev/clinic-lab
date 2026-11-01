// Runs once before the suite: wipes and re-seeds the lab database so every run starts from the same rows.
import 'dotenv/config';
import { seedDb } from '../../../server/scripts/seed.js';
import { loadConfig, type DbConfig } from '../../../server/src/config.js';

// Reset + seed. Refuses non-local hosts and non-lab databases (resetDb's guard); an unreachable DB gives a one-line error.
export async function prepareDatabase(db: DbConfig, opts: { waitMs?: number } = {}): Promise<void> {
  await seedDb(db, opts);
}

export default async function globalSetup(): Promise<void> {
  await prepareDatabase(loadConfig().db);
}
