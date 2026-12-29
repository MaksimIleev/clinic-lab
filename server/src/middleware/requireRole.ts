import type { RequestHandler } from 'express';
import { Pool, RowDataPacket } from 'mysql2/promise';
import { sessions } from '../auth/sessions';

type Role = "doctor" | "front_desk";

export function requireRole(pool: Pool, roles: Role[]): RequestHandler {
    return async(req, res, next) => {
        // request header:  Authorization: Bearer <token>
        const token = req.header('Authorization')?.replace('Bearer ', '').trim() ?? '';

        //  401 { error }  no header, or token not in `sessions`
        if(!token || sessions.get(token) === undefined)
            return res.status(401).json({ error: 'Unauthorized' });

        // 403 { error } - known user, wrong role
        const id = sessions.get(token);
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT * FROM users WHERE id = ?`, [id]
        );
        const row = rows[0];
        if(!row)
            return res.status(401).json({ error: 'Unauthorized'});
        if(!roles.includes(row.role))
            return res.status(403).json({ error: 'Forbidden'});

        // success
        next();
    };
}
