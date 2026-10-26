import express, { type Express } from 'express';
import type { Pool } from 'mysql2/promise';
import { healthRouter } from './routes/health.js';

// Builds the API. New routers mount under /api the same way healthRouter does.
export function createApp(deps: { pool: Pool }): Express {
  const app = express();
  app.use(express.json());

  const api = express.Router();
  api.use(healthRouter(deps.pool));
  api.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use('/api', api);
  return app;
}
