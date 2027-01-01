import { Router, type Request, type Response } from 'express';
import type { Pool, RowDataPacket } from 'mysql2/promise';
import type { Patient, PatientListItem, PatientListResponse, Visit } from '../domain/types.js';
import { requireRole } from '../middleware/requireRole.js';

export type PatientResponse = { patient: Patient } | { error: string };
export type AppointmentsResponse = { appointments: Visit[] } | { error: string }

// Makes %, _ and \ in user input match literally inside a LIKE pattern.
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export function patientsRouter(pool: Pool): Router {
  const router = Router();
  /**
   * GET /api/patients?q= -> 200 { patients: PatientListItem[] }
   * - q is a case-insensitive substring of first name, last name or email.
   * - requires 'doctor' or 'front_desk' role
   * 401 for invalid auth token
   * Note: no 403, both roles are allowed
   */
  router.get('/patients', requireRole(pool, ['doctor', 'front_desk']), async (req: Request, res: Response<PatientListResponse>) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const like = `%${escapeLike(q)}%`;
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.id, p.first_name AS firstName, p.last_name AS lastName,
              DATE_FORMAT(p.date_of_birth, '%Y-%m-%d') AS dateOfBirth,
              p.email, p.phone, COUNT(a.id) AS appointmentCount
         FROM patients p
         LEFT JOIN appointments a ON a.patient_id = p.id
        WHERE ? = '' OR p.first_name LIKE ? OR p.last_name LIKE ? OR p.email LIKE ?
        GROUP BY p.id
        ORDER BY p.last_name, p.first_name, p.id`,
      [q, like, like, like],
    );
    const patients: PatientListItem[] = rows.map((r) => ({
      id: r.id,
      firstName: r.firstName,
      lastName: r.lastName,
      dateOfBirth: r.dateOfBirth,
      email: r.email,
      phone: r.phone,
      appointmentCount: Number(r.appointmentCount),
    }));
    res.json({ patients });
  });
  /**
   * GET /api/patients/:id → 200 { patient: Patient } required roles: 'doctor' or 'front_desk'
   * 400 for malformed :id parameter, 401 for no valid auth token, 404 for unknown patient id
   * Note: no 403 because all available roles are allowed to access this endpoint
   */
  router.get('/patients/:id', requireRole(pool, ['doctor', 'front_desk']), async (req: Request<{ id: string }>, res: Response<PatientResponse>) => {
    // validate params
    if (!/^[0-9]+$/.test(req.params.id)) {
       return res.status(400).json({ error: 'Malformed request'});
    }
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, first_name AS firstName, last_name AS lastName,
              DATE_FORMAT(date_of_birth, '%Y-%m-%d') AS dateOfBirth, email, phone
         FROM patients WHERE id = ?`,
      [req.params.id],
    );
    const row = rows[0]; // tsc type: RowDataPacket (noUncheckedIndexedAccess off); runtime: undefined when no match
    if (!row) return void res.status(404).json({ error: 'Patient not found' });
    res.json({ patient: row as Patient }); // boundary: `as` tells tsc only; the SELECT column list must match Patient
  });

   /**
   * GET: /api/patients/:id/appointments → 200 { appointments: Visit[] } required roles: 'doctor' or 'front_desk'
   * 400 for malformed :id parameter, 401 for no valid auth token, 404 for unknown patient id
   * Note: no 403 because all available roles are allowed to access this endpoint
   */
  router.get('/patients/:id/appointments', requireRole(pool, ['doctor', 'front_desk']), async(req: Request<{ id: string}>, res: Response<AppointmentsResponse>) => {
    const patientId = req.params.id;
    // validate params
    if (!/^[0-9]+$/.test(patientId)) {
      return res.status(400).json({ error: 'Invalid patient id parameter'})
    }

    // fetch patient and appointments
    const [patientResult] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM patients WHERE id = ?`, [patientId]
    );
    if (!patientResult[0])
      return res.status(404).json({ error: 'Patient not found'});

    const [appointmentResult] = await pool.query<RowDataPacket[]>(
      `SELECT
        id,
        patient_id as patientId,
        reason,
        date_format(scheduled_at, '%Y-%m-%d %H:%i:%s') as scheduledAt,
        status
       FROM appointments WHERE patient_id = ? ORDER by scheduled_at, id`,
       [patientId]
    );
    return res.status(200).json({ appointments: appointmentResult as Visit[]})
  });

  return router;
}
