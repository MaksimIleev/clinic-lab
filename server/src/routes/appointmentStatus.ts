import { Router, Request, Response } from 'express';
import { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Visit, VisitStatus } from '../domain/types';
import { number, z } from 'zod';
import { sendValidationError } from './validation';

type AppointmentStatusResponse = { appointment: Visit } | { error: string }

const validStatuses: VisitStatus[] = ['scheduled', 'completed', 'cancelled', 'no_show'];
const AppointmentStatusSchema = z.object({
    status:
        z.enum(validStatuses, { error: 'Invalid status value'})
});

const ParamsSchema = z.object({
    id: z.string()
    .regex(/^\d+$/, { error: 'Malformed request'})
    .transform((id) => Number(id))
    .pipe(z.number().positive())
})

export function appointmentStatusRouter(pool: Pool): Router {
    const router = Router();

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