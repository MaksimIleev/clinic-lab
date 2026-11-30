// Compile-time checks for domain types. Nothing here runs: `npm run typecheck` is the test.
// The directive "@ts-expect-error" passes only if the next line IS an error; if the line compiles, tsc reports the unused directive.
import type { LabResult, Visit, VisitStatus } from './types.js';

export const ok: VisitStatus = 'cancelled';

// @ts-expect-error -- US spelling; the appointments ENUM says 'cancelled'
export const typo: VisitStatus = 'canceled';

export const visit: Visit = { id: 1, patientId: 1, scheduledAt: '2030-03-05 09:00:00', reason: null, status: 'no_show' };

export const result: LabResult = { id: 1, visitId: 5, testName: 'HbA1c', value: 5.4, unit: '%', status: 'final' };

// @ts-expect-error -- 'done' is not a LabResultStatus
export const badResult: LabResult = { ...result, status: 'done' };
