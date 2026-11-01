import { Router } from 'express';
import type { Pool, RowDataPacket } from 'mysql2/promise';

export type PatientListItem = {
  id: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string | null;
  phone: string | null;
  appointmentCount: number;
};

// Makes %, _ and \ in user input match literally inside a LIKE pattern.
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

// GET /api/patients?q= → 200 { patients: PatientListItem[] }; q is a case-insensitive substring of first name, last name or email.
export function patientsRouter(pool: Pool): Router {
  const router = Router();
  router.get('/patients', async (req, res) => {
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
  return router;
}
