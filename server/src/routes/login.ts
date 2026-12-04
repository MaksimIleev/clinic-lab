import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { Router, Request, Response } from 'express';
import { Pool, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { sendValidationError } from './validation';
import { sessions } from '../auth/sessions';

export const LoginSchema = z.object({
    email: z.email({ error: 'Invalid email address' }).nonempty('Email required'),
    password: z.string({ error: 'password has to be string' }).nonempty({ error: 'Password required' })
});

export function loginRouter(pool: Pool): Router {
    const router = Router();

    router.post('/login', async(req: Request, res: Response) => {
        const parsed = LoginSchema.safeParse(req.body);

        if (!parsed.success) return sendValidationError(res, parsed.error);
        const data = parsed.data;

        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT id as user_id, password_hash, password_salt
            FROM users WHERE email = ?`, [data.email]
        );
        const row = rows[0];
        if(!row) {
            return res.status(401).json({ error: 'Unauthorized'});
        }

        const actual = scryptSync(data.password, row.password_salt, 64);
        const expected = Buffer.from(row.password_hash, 'hex');
        const matches = timingSafeEqual(actual, expected);
        if(!matches) {
            return res.status(401).json({ error: 'Unauthorized'})
        }

        // save session token
        const token = randomBytes(16).toString('hex');
        sessions.set(token, row.user_id);

        return res.status(200).json({ token })
    });

    return router;
}