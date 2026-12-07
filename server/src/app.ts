import express, { type ErrorRequestHandler, type Express } from 'express';
import type { Pool } from 'mysql2/promise';
import { appointmentsRouter } from './routes/appointments.js';
import { healthRouter } from './routes/health.js';
import { intakeRouter } from './routes/intake.js';
import { patientsRouter } from './routes/patients.js';
import { visitsRouter } from './routes/visits.js';
import { frontDeskRouter } from './routes/frontDesk.js';
import { loginRouter } from './routes/login.js';
import { appointmentStatusRouter } from './routes/appointmentStatus.js';

// Builds the API. New routers mount under /api the same way healthRouter does.
export function createApp(deps: { pool: Pool }): Express {
  const app = express();
  app.use(express.json());

  const api = express.Router();
  api.use(healthRouter(deps.pool));
  api.use(patientsRouter(deps.pool));
  api.use(appointmentsRouter(deps.pool));
  api.use(intakeRouter(deps.pool));
  api.use(visitsRouter(deps.pool));
  api.use(frontDeskRouter(deps.pool));
  api.use(loginRouter(deps.pool));
  api.use(appointmentStatusRouter(deps.pool));
  api.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use('/api', api);
  // Unexpected failures (for example the database being down) answer JSON, never a stack trace.
  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal error' });
  };
  app.use(onError);
  return app;
}
