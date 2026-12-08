import { Router, Request, Response } from 'express';
import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { isRealDate, sendValidationError } from './validation.js';
import type {  Visit, VisitStatus} from '../domain/types.js';

export const VALID_STATUSES: VisitStatus[] = ['scheduled', 'completed', 'cancelled', 'no_show'];
const DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

const BookingSchema = z.object({
  patientId: z.number({ error: 'patientId is required' }).int().positive(),
  scheduledAt: z
    .string({ error: 'scheduledAt is required' })
    .regex(DATETIME, 'Use the format YYYY-MM-DDTHH:mm')
    .refine((s) => {
      const m = DATETIME.exec(s); // refinements still run after a regex failure
      if (!m) return false;
      const [y, mo, d, h, mi] = m.slice(1).map(Number);
      return isRealDate(y, mo, d) && h < 24 && mi < 60;
    }, 'Not a real date and time')
    .refine((s) => new Date(s).getTime() > Date.now(), 'Must be in the future'),
  reason: z.string().trim().max(255, 'At most 255 characters').optional(),
});

interface AppointmentsQuery {
  status?: VisitStatus
}
export type AppointmentsResponse = { appointments: Visit[] } | { error: string }
export type AppointmentStatusResponse = { appointment: Visit } | { error: string }

const AppointmentStatusSchema = z.object({
    status: z.enum(VALID_STATUSES, { error: 'Invalid status value'})
});

const ParamsSchema = z.object({
    id: z.string()
    .regex(/^\d+$/, { error: 'Malformed request'})
    .transform((id) => Number(id))
    .pipe(z.number().positive({error: 'Id cannot be 0'}))
})

// POST /appointments → 201 { appointment } | 400 validation | 404 unknown patient | 409 same patient and time already booked.
export function appointmentsRouter(pool: Pool): Router {
  const router = Router();
  router.post('/appointments', async (req, res) => {
    const parsed = BookingSchema.safeParse(req.body);
    if (!parsed.success) return sendValidationError(res, parsed.error);
    const { patientId, scheduledAt } = parsed.data;
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- '' means "not entered": store NULL (|| on purpose)
    const reason = parsed.data.reason || null;
    const when = `${scheduledAt.replace('T', ' ')}:00`;

    const [patients] = await pool.query<RowDataPacket[]>('SELECT id FROM patients WHERE id = ?', [patientId]);
    if (patients.length === 0) return void res.status(404).json({ error: 'Patient not found' });

    // One statement checks for a clash and inserts, so two quick requests cannot both succeed.
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO appointments (patient_id, scheduled_at, reason)
       SELECT ?, ?, ? FROM DUAL
        WHERE NOT EXISTS (SELECT 1 FROM appointments WHERE patient_id = ? AND scheduled_at = ? AND status <> 'cancelled')`,
      [patientId, when, reason, patientId, when],
    );
    if (result.affectedRows === 0) {
      return void res.status(409).json({ error: 'Patient already has an appointment at that time' });
    }
    res.status(201).json({
      appointment: { id: result.insertId, patientId, scheduledAt: when, reason, status: 'scheduled' },
    });
  });

  /**
   * GET /api/appointments?status='scheduled'|'completed'|'cancelled'|'no_show'
   * Generic order: Request<Params, Res, Body, ReqQuery>
   * */
  router.get('/appointments', async(req: Request<{}, AppointmentsResponse, {}, AppointmentsQuery>, res: Response<AppointmentsResponse>) => {

    const statuses = [req.query.status].flat().filter(Boolean);

    // Type predicate narrows `statuses` to `VisitStatus[]` if true
    const areValidStatuses = statuses.every(
      (s): s is VisitStatus => typeof s === 'string' && VALID_STATUSES.includes(s as VisitStatus)
    );

    if (!areValidStatuses) {
      return res.status(400).json({
        error: `Invalid status: '${statuses}'. Allowed statuses: ${VALID_STATUSES.join(', ')}`,
      });
    }

    let whereClause: string = '';
    if (statuses.length) {
      whereClause += `WHERE status in (?)`
    }

    const [result] = await pool.query<RowDataPacket[]>(
      `SELECT
        id,
        patient_id as patientId,
        reason,
        date_format(scheduled_at, '%Y-%m-%d %H:%i:%s') as scheduledAt,
        status
      FROM appointments ${whereClause}
      ORDER BY scheduled_at, id
      `, [statuses]
    )
    return res.status(200).json({ appointments: result as Visit[]})
  })

  // PATCH /api/appointments/:id/status
  router.patch('/appointments/:id/status', async (req: Request<{id: string}>, res: Response<AppointmentStatusResponse>) => {
    const parsedParam = ParamsSchema.safeParse(req.params);
    if (!parsedParam.success) return sendValidationError(res, parsedParam.error)
    const { id } = parsedParam.data;

    const parsedBody = AppointmentStatusSchema.safeParse(req.body);
    if (!parsedBody.success) return sendValidationError(res, parsedBody.error);
    const { status } = parsedBody.data;

    // get appointments from DB
    const [rows] = await pool.query<RowDataPacket[]>(`SELECT * FROM appointments WHERE id = ?`, [id])
    const row = rows[0];
    if (!row)
        return res.status(404).json({ error: 'Appointment not found'});

    // update status
    const [result] = await pool.query<ResultSetHeader>(`UPDATE appointments SET status = ? WHERE id = ?`, [status, id]);
    if(result.affectedRows === 0 && row.status !== status)
      return res.status(409).json({ error: 'Unable to update the status for this appointment'})

    const [updated] = await pool.query<RowDataPacket[]>(`
        SELECT
        id,
        patient_id as patientId,
        reason,
        date_format(scheduled_at, '%Y-%m-%d %H:%i:%s') as scheduledAt,
        status
        FROM appointments WHERE id = ?`, [id]);

      // success
      return res.status(200).json({ appointment: updated[0] as Visit })
    })

  return router;
}
