// Domain types: the shapes ClinicLab's code talks about, in camelCase.
// Types are checked by tsc at compile time and erased at runtime: they guard code tsc can see,
// not rows coming back from MySQL or JSON coming in over HTTP.

// Body of any 4xx/5xx answer
export type ErrorResponse = { error: string };

// One row of `patients` (db/migrations/V1__baseline.sql). Worked example.
export type Patient = {
  id: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string; // 'YYYY-MM-DD'
  email: string | null; // column is NULL-able
  phone: string | null; // column is NULL-able
};

// VisitStatus = union of string literal types, same values as the appointments.status ENUM.
export type VisitStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';

// Fields: id, patientId, scheduledAt ('YYYY-MM-DD HH:mm:ss'), reason (NULL-able), status (VisitStatus).
export type Visit = {id: number, patientId: number, scheduledAt: string, reason: string | null, status: VisitStatus}

export type LabResultStatus = 'pending' | 'final' | 'corrected';

export type LabResult = {id: number, visitId: number, testName: string, value: number | null, unit: string, status: LabResultStatus}

// GET /api/patients/:id/lab-results -> 200
export type LabResultsResponse = { labResults: LabResult[] };

export type PatientListItem = {
  id: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string | null;
  phone: string | null;
  appointmentCount: number;
}

export type PatientListResponse = { patients: PatientListItem[] }