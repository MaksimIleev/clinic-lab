import type { RequestHandler } from 'express';

type Role = "doctor" | "front_desk";

export function requireRole(role: Role): RequestHandler {
    return (req, res, next) => {
        if (req.headers['x-role'] !== role) {
            res.status(403).json({ error: 'Forbidden' });
            return;
        }
        next();
    };
}
