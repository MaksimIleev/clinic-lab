import { Router } from 'express';
import { requireRole } from '../middleware/requireRole.js';
import { Pool } from 'mysql2/promise';

// GET /api/admin/visits → 200 { visits: [] } with Authorization: Bearer <token>, otherwise 403 { error }
// requireRole(["doctor"]) returns middleware that captures role; each call = its own role.
export function visitsRouter(pool: Pool): Router {
  const router = Router();

  // 401 - (no valid token),  403 -(wrong role)
  router.get('/admin/visits', requireRole(pool, ['doctor']), (_req, res) => {
    res.json({ visits: [] });
  });
  return router;
}
