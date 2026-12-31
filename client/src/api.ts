import type { LabResult, LabResultsResponse, PatientListItem, PatientListResponse, Visit } from "../../server/src/domain/types";
export type { PatientListItem, PatientListResponse };
export type Health = { status: string; db: string };

// Thrown for any failed API call. `fields` maps a field name to the server's message (empty when none).
export class ApiRequestError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

let token: string|null = null;
export function setAuthToken(authToken: string|null) {
  token = authToken;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if(token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiRequestError('API unreachable', 0);
  }
  const body = (await res.json().catch(() => null)) as (T & { error?: string; fields?: Record<string, string> }) | null;
  if (!res.ok) throw new ApiRequestError(body?.error ?? `Request failed (${res.status})`, res.status, body?.fields ?? {});
  return body as T;
}

// GET /api/health. The API answers 503 with a JSON body when the DB is down, so read the body either way.
export async function getHealth(): Promise<Health> {
  const res = await fetch('/api/health');
  return (await res.json()) as Health;
}

export async function listPatients(q = '', signal?: AbortSignal): Promise<PatientListItem[]> {
  const { patients } = await request<PatientListResponse>(`/api/patients?q=${encodeURIComponent(q)}`, { signal });
  return patients;
}

export function postJson<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

export type BookingInput = { patientId: number; scheduledAt: string; reason?: string };

// POST /api/appointments. scheduledAt is 'YYYY-MM-DDTHH:mm' (the value of a datetime-local input).
export async function bookAppointment(input: BookingInput): Promise<{ id: number; scheduledAt: string }> {
  const { appointment } = await postJson<{ appointment: { id: number; scheduledAt: string } }>('/api/appointments', input);
  return appointment;
}

export async function getPatientAppointments(id: number): Promise<Visit[]> {
  const { appointments } = await request<{ appointments: Visit[]}>(`/api/patients/${id}/appointments`);
  return appointments;
}

export async function getPatientLabResults(id: number): Promise<LabResult[]> {
  const { labResults } = await request<LabResultsResponse>(`/api/patients/${id}/lab-results`);
  return labResults;
}

export type IntakeInput = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  sex: 'female' | 'male' | 'other' | 'prefer_not_to_say';
  email?: string;
  phone?: string;
  addressLine?: string;
  city?: string;
  postalCode?: string;
  insuranceProvider?: 'none' | 'fake_health_plus' | 'demo_mutual' | 'sample_care';
  allergies?: string;
  consentTreatment: boolean; // the server accepts only true; false is sent on purpose so its message shows
};

export function submitIntake(input: IntakeInput): Promise<{ patientId: number; intakeId: number }> {
  return postJson('/api/intake', input);
}

export async function login(email: string, password:string): Promise<void> {
  const resp = await postJson<{ token: string }>('/api/login', { email, password });
  setAuthToken(resp.token);
}