// CLI behind `npm run db:migrate`: applies pending files from db/migrations to the local clinic_lab DB.
import 'dotenv/config';
import { loadConfig } from '../src/config.js';
import { migrate } from '../src/db/migrate.js';

try {
  const { db } = loadConfig();
  const r = await migrate(db);
  console.log(`${db.database}: applied [${r.applied.join(', ')}], already applied [${r.alreadyApplied.join(', ')}]`);
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
