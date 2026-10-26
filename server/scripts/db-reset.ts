// CLI behind `npm run db:reset`: drops and recreates the local clinic_lab schema.
import 'dotenv/config';
import { loadConfig } from '../src/config.js';
import { resetDb } from '../src/db/reset.js';

try {
  const { db } = loadConfig();
  const { tables, ms } = await resetDb(db);
  console.log(`Reset ${db.database}: ${tables.length} tables in ${ms} ms`);
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
