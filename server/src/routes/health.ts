import { Router } from 'express';
import type { Pool } from 'mysql2/promise';
import { pingDb } from '../db/pool.js';

// GET /api/health → 200 { status: 'ok', db: 'up' } | 503 { status: 'degraded', db: 'down' }
export function healthRouter(pool: Pool): Router {
  const router = Router();
  router.get('/health', async (_req, res) => {
    if (await pingDb(pool)) {
      res.json({ status: 'ok', db: 'up' });
    } else {
      res.status(503).json({ status: 'degraded', db: 'down' });
    }
  });
  return router;
}
