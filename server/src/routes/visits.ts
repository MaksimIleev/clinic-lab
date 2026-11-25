import { Router } from 'express';
import { requireRole } from '../middleware/requireRole.js';

// GET /api/admin/visits → 200 { visits: [] } with X-Role: doctor, otherwise 403 { error }
// requireRole("doctor") returns middleware that captures role; each call = its own role.
export function visitsRouter(): Router {
  const router = Router();
  router.get('/admin/visits', requireRole("doctor"), (_req, res) => {
    res.json({ visits: [] });
  });
  return router;
}
