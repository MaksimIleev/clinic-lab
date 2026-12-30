import { Router, type Request, type Response } from 'express';
import type { Pool, RowDataPacket } from 'mysql2/promise';
import type { ErrorResponse, LabResult, LabResultsResponse } from '../domain/types.js';
import { requireRole } from '../middleware/requireRole.js';

export function labResultsRouter(pool: Pool): Router {
  const router = Router();
   /**
   * GET /api/patients/:id/lab-results — requires 'doctor' or 'front_desk' role, returns every lab result from that patient's appointments.
   * 400 for a malformed id, 401 for no valid token, 403 for a wrong role, 404 for an unknown patient,
   * 200 with [] for a patient with no results.
   */
  router.get('/patients/:id/lab-results', requireRole(pool, ['doctor', 'front_desk']), async (req: Request<{ id: string }>, res: Response<LabResultsResponse | ErrorResponse>) => {
    const patientId = req.params.id;
    if (!/^[0-9]+$/.test(patientId)) return void res.status(400).json({ error: 'Invalid patient id parameter' });

    const [patients] = await pool.query<RowDataPacket[]>('SELECT id FROM patients WHERE id = ?', [patientId]);
    if (!patients[0]) return void res.status(404).json({ error: 'Patient not found' });

    // mysql2 returns DECIMAL as a string ('5.40'); CAST ... AS DOUBLE makes it a JSON number. NULL stays NULL.
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT l.id, l.appointment_id AS visitId, l.test_name AS testName,
              CAST(l.value AS DOUBLE) AS value, l.unit, l.status
         FROM lab_results l
         JOIN appointments a ON a.id = l.appointment_id
        WHERE a.patient_id = ?
        ORDER BY a.scheduled_at, l.id`,
      [patientId],
    );
    res.json({ labResults: rows as LabResult[] }); // boundary: `as` tells tsc only; the column list must match LabResult
  });

  return router;
}
