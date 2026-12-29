import { Router } from 'express';
import { requireRole } from '../middleware/requireRole.js';
import { Pool } from 'mysql2/promise';

// GET /api/front-desk/schedule → 200 { schedules: [] } with Auth token, otherwise 403 { error }
export function frontDeskRouter(pool: Pool): Router {
  const router = Router();

  // 401 - (no valid token),  403 -(wrong role)
  router.get('/front-desk/schedule', requireRole(pool, ['front_desk']), (_req, res) => {
    res.json({ schedules: [] });
  });
  return router;
}