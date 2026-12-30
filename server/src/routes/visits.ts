import { Router } from 'express';
import { requireRole } from '../middleware/requireRole.js';
import { Pool } from 'mysql2/promise';

export function visitsRouter(pool: Pool): Router {
  const router = Router();
  /**
   * GET /api/admin/visits - requires 'doctor' role, retunrs Visit[]
   * 401 for no valid token, 403 for a wrong role
   * 200 with Visit[]
   */
  router.get('/admin/visits', requireRole(pool, ['doctor']), (_req, res) => {
    res.json({ visits: [] });
  });
  return router;
}
