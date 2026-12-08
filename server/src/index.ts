import 'dotenv/config';
import { createApp } from './app.js';
import { loadConfig, type AppConfig } from './config.js';
import { createPool } from './db/pool.js';

let config: AppConfig;
try {
  config = loadConfig();
} catch (err) {
  // eslint-disable-next-line no-console
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}

const app = createApp({ pool: createPool(config.db) });

// Express 5 passes listen errors (e.g. EADDRINUSE) to this callback instead of throwing.
app.listen(config.port, (err) => {
  if (err) {
    const inUse = (err as NodeJS.ErrnoException).code === 'EADDRINUSE';
    // eslint-disable-next-line no-console
    console.error(
      inUse
        ? `Port ${config.port} in use — stop the other server or set PORT in .env`
        : `API could not listen on port ${config.port}: ${err.message}`,
    );
    process.exit(1);
  }
  // eslint-disable-next-line no-console
  console.log(`API on http://localhost:${config.port}`);
});
