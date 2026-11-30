// Compile-time checks for GET /api/patients/:id. Nothing here runs: `npm run typecheck` is the test.
// The directive "@ts-expect-error" passes only if the next line IS an error; if the line compiles, tsc reports the unused directive.
import type { Response } from 'express';
import type { PatientResponse } from './patients.js';

declare const res: Response<PatientResponse>;

export const ok = (): Response => res.json({ error: 'Patient not found' });

// @ts-expect-error -- typo: "patinet" is not a key of PatientResponse
export const typo = (): Response => res.json({ patinet: { id: 1 } });
