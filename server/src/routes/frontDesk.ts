import { Router } from 'express';
import { requireRole } from '../middleware/requireRole.js';
import { Pool } from 'mysql2/promise';

export function frontDeskRouter(pool: Pool): Router {
  const router = Router();

  /**
   * GET /api/front-desk/schedule - requires 'front_desk' role
   * 401 for no valid token, 403 for a wrong role
   * 200 { schedules: [] }
   */
  router.get('/front-desk/schedule', requireRole(pool, ['front_desk']), (_req, res) => {
    res.json({ schedules: [] });
  });
  return router;
}