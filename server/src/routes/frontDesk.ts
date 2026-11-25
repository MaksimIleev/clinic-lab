import { Router } from 'express';
import { requireRole } from '../middleware/requireRole.js';

// GET /api/front-desk/schedule → 200 { schedules: [] } with X-Role: front_desk, otherwise 403 { error }
export function frontDeskRouter(): Router {
  const router = Router();
  router.get('/front-desk/schedule', requireRole("front_desk"), (_req, res) => {
    res.json({ schedules: [] });
  });
  return router;
}