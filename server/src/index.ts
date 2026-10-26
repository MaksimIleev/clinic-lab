import 'dotenv/config';
import { createApp } from './app.js';
import { loadConfig, type AppConfig } from './config.js';
import { createPool } from './db/pool.js';

let config: AppConfig;
try {
  config = loadConfig();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}

const app = createApp({ pool: createPool(config.db) });

app.listen(config.port, () => {
  console.log(`API on http://localhost:${config.port}`);
});
