import { APIRequestContext, expect, test } from '@playwright/test';
import { Visit, VisitStatus} from '../../../../server/src/domain/types'
import { tokenFor } from '../../helpers/auth';

async function getAppointmentsByStatus(status: VisitStatus, appointments: Visit[]): Promise<Visit[]> {
    return appointments.filter((a) => { return a.status === status });
}

type IntakeData = {
    firstName: string,
    lastName: string,
    dateOfBirth: string,
    sex: string,
    email: string,
    consentTreatment: boolean,
}

async function createIntake(request: APIRequestContext, intakeData?: IntakeData): Promise<{intakeId: string, patientId: string}> {
  const data = {
    firstName: intakeData?.firstName ?? 'Test',
    lastName: intakeData?.lastName ?? 'Person',
    dateOfBirth: intakeData?.dateOfBirth ?? '1990-01-01',
    sex: intakeData?.sex ?? 'other',
    email: intakeData?.email ?? `test_${Date.now()}@example.com`,
    consentTreatment: intakeData?.consentTreatment ?? true,
  }
  const intakeRes = await request.post('/api/intake', { data });
  expect(intakeRes.status()).toBe(201);
  const res = await intakeRes.json();
  return res;
}

type AppointmentData = {
  patientId: string,
  scheduledAt: string,
  reason: string
}
async function createAppointment(request: APIRequestContext, data: AppointmentData): Promise<Visit> {
  const appointment = await request.post('/api/appointments', { data, headers: { Authorization: `Bearer ${doctorToken}`} });
  expect(appointment.status()).toBe(201);
  const json = await appointment.json();
  return json.appointment as Visit
}

let doctorToken = '';
let deskToken = '';

test.beforeAll(async ({ request }) => {
  doctorToken = await tokenFor(request, 'doctor');
  deskToken = await tokenFor(request, 'front_desk');
})

test('status filter returns only that status', async ({ request }) => {
  const res = await request.get('/api/appointments?status=completed', {
    headers: { Authorization: `Bearer ${doctorToken}`}
  });
  // status, how many, and what must be true of every item
  expect(res.status()).toBe(200);
  const body = await res.json();
  const appointments = body.appointments;
  expect(appointments).toHaveLength(12);
  const result: Visit[] = appointments as Visit[];
  const areAllCompleted = result.every((a) => a.status === 'completed');
  expect(areAllCompleted).toBeTruthy();
});

test('no filter returns every appointment', async ({ request }) => {
  const res = await request.get('/api/appointments', {
    headers: { Authorization: `Bearer ${doctorToken}`}
  });
  // status and how many
  expect(res.status()).toBe(200);
  const body = await res.json();
  const appointments = body.appointments;
  expect(appointments.length).toBeGreaterThanOrEqual(27);

  // 12 'completed' when DB seeded
  const completed = await getAppointmentsByStatus('completed', appointments);
  expect(completed.length).toBeGreaterThanOrEqual(12);
  expect(completed.map((c) => { return c.id })).toEqual(
    expect.arrayContaining([1,3,5,6,8,10,14,17,19,22,25,27])
  );

  // 6 `scheduled` when DB seeded
  const scheduled = await getAppointmentsByStatus('scheduled', appointments);
  expect(scheduled.length).toBeGreaterThanOrEqual(6);
  expect(scheduled.map((c) => { return c.id })).toEqual(
    expect.arrayContaining([2,9,11,13,20,26])
  );

  // 5 `no_show` when DB seeded
  const no_show = await getAppointmentsByStatus('no_show', appointments);
  expect(no_show.length).toBeGreaterThanOrEqual(5);
  expect(no_show.map((c) => { return c.id })).toEqual(
    expect.arrayContaining([4,12,16,18,23])
  );

  // 4 `cancelled` when DB seeded
  const cancelled = await getAppointmentsByStatus('cancelled', appointments);
  expect(cancelled.length).toBeGreaterThanOrEqual(4);
  expect(cancelled.map((c) => { return c.id })).toEqual(
    expect.arrayContaining([7, 15, 21, 24])
  );
});

test('unknown status is refused', async ({ request }) => {
  const res = await request.get('/api/appointments?status=bogus', {
    headers: { Authorization: `Bearer ${doctorToken}`}
  });
  // status and body
  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body).toEqual({
    error: `Invalid status: 'bogus'. Allowed statuses: scheduled, completed, cancelled, no_show`,
  });
});

test('booking creates an appointment, and the same slot is refused', async ({ request }) => {
  const intakeData = {
    firstName: 'Test',
    lastName: 'Person',
    dateOfBirth: '1990-01-01',
    sex: 'other',
    email: `test_${Date.now()}@example.com`,
    consentTreatment: true,
  }
  const intakeRes = await request.post('/api/intake', { data: intakeData });
  expect(intakeRes.status()).toBe(201);
  const res = await intakeRes.json();
  const id = res.patientId;

  const data = { patientId: id, scheduledAt: '2031-01-15T10:00', reason: 'Checkup' };
  const first = await request.post('/api/appointments', { data, headers: { Authorization: `Bearer ${doctorToken}`} });
  expect(first.status()).toBe(201);

  const second = await request.post('/api/appointments', { data, headers: { Authorization: `Bearer ${doctorToken}`} });
  expect(second.status()).toBe(409);
});

test('booking for an unknown patient is 404', async ({ request }) => {
  const res = await request.post('/api/appointments', {
    data: { patientId: 9999, scheduledAt: '2031-02-10T10:00' },
    headers: { Authorization: `Bearer ${doctorToken}`}
  });
  // status and body
  expect(res.status()).toBe(404);
  expect(await res.json()).toEqual({ error: 'Patient not found' });
});

const data = [
    {scheduledAt: '2020-12-31T23:59', response: {error: 'Validation failed', fields: { scheduledAt: 'Must be in the future'}}},
    {scheduledAt: '2031-12-31 23:59', response: {error: 'Validation failed', fields: { scheduledAt: 'Use the format YYYY-MM-DDTHH:mm'}}},
    {scheduledAt: '2031-31-12T23:59', response: {error: 'Validation failed', fields: { scheduledAt: 'Not a real date and time'}}},
    {scheduledAt: '2031-02-30T23:59', response: {error: 'Validation failed', fields: { scheduledAt: 'Not a real date and time'}}},
    {scheduledAt: 0, response: {error: 'Validation failed', fields: { scheduledAt: 'scheduledAt is required'}}},
    {scheduledAt: null, response: {error: 'Validation failed', fields: { scheduledAt: 'scheduledAt is required'}}},
    {scheduledAt: '', response: {error: 'Validation failed', fields: { scheduledAt: 'Use the format YYYY-MM-DDTHH:mm'}}},
    {response: {error: 'Validation failed', fields: { scheduledAt: 'scheduledAt is required'}}},
];
for (const d of data) {
    test (`booking with a '${d.scheduledAt}' time is 400 ${d.response.fields['scheduledAt']}`, async({ request }) => {
      const res = await request.post('/api/appointments', {
        data: { patientId: 1, scheduledAt: d.scheduledAt },
        headers: { Authorization: `Bearer ${doctorToken}`}
      });
      expect(res.status()).toBe(400);
      expect(await res.json()).toEqual(d.response);
    })
}

test('PATCH /appointments/:id/status - 200', async({request}) => {
  const intake = await createIntake(request);
  const appointment = await createAppointment(request, { patientId: intake.patientId, scheduledAt: '2031-01-10T12:20', reason: 'Checkup'})
  const res = await request.patch(`/api/appointments/${appointment.id}/status`, {
    data: { status: 'no_show'},
    headers: { Authorization: `Bearer ${doctorToken}`}
  });
  expect(res.status()).toBe(200);
  const json = await res.json();
  expect(json.appointment.id, 'Appointment id should match').toBe(appointment.id);
  expect(json.appointment.status, 'Updated appointment status').toBe('no_show')
})

test('PATCH /appointments/:id/status with {status: <same_status>  - 200', async({request}) => {
  const intake = await createIntake(request);
  const appointment = await createAppointment(request, { patientId: intake.patientId, scheduledAt: '2031-01-10T12:20', reason: 'Checkup'})
  // First update
  const res = await request.patch(`/api/appointments/${appointment.id}/status`, {
    data: { status: 'no_show'},
    headers: { Authorization: `Bearer ${doctorToken}`}
  });
  expect(res.status()).toBe(200);
  const json = await res.json();
  expect(json.appointment.id, 'Appointment id should match').toBe(appointment.id);
  expect(json.appointment.status, 'Updated appointment status').toBe('no_show')
  // Second update
  const res2 = await request.patch(`/api/appointments/${appointment.id}/status`, {
    data: { status: 'no_show'},
    headers: { Authorization: `Bearer ${doctorToken}`}
  });
  expect(res2.status()).toBe(200);
  const json2 = await res2.json();
  expect(json2.appointment.id, 'Appointment id should match').toBe(appointment.id);
  expect(json2.appointment.status, 'Updated appointment status').toBe('no_show')
})


test(`PATCH /appointments/:id/status with all statuses - 200`, async({request}) => {
   const allowedStatuses = ['scheduled', 'completed', 'cancelled', 'no_show']
   const intake = await createIntake(request);
   const appointment = await createAppointment(request, { patientId: intake.patientId, scheduledAt: '2031-01-10T12:20', reason: 'Checkup'})
   // update
   for (const status of allowedStatuses) {
      const res = await request.patch(`/api/appointments/${appointment.id}/status`, {
        data: { status: status},
        headers: { Authorization: `Bearer ${doctorToken}`}
      });
      expect(res.status()).toBe(200);
      const json = await res.json();
      expect(json.appointment.id, 'Appointment id should match').toBe(appointment.id);
      expect(json.appointment.status, 'Updated appointment status').toBe(status);
   }
})

test('PATCH /appointments/1e3/status - 400 Malformed request', async({request}) => {
  const res = await request.patch(`/api/appointments/1e3/status`, {
    data: { status: 'no_show'},
    headers: { Authorization: `Bearer ${doctorToken}`}
  });
  expect(res.status()).toBe(400);
  expect(await res.json()).toEqual({ error: 'Validation failed', fields: { id: 'Malformed request'}});
})

test('PATCH /appointments/0/status - 400 Malformed request', async({request}) => {
  const res = await request.patch(`/api/appointments/0/status`, {
    data: { status: 'no_show'},
    headers: { Authorization: `Bearer ${doctorToken}`}
  });
  expect(res.status()).toBe(400);
  expect(await res.json()).toEqual({ error: 'Validation failed', fields: { id: 'Id cannot be 0'}});
})

test('PATCH /appointments/:id/status with { status: bogus} - 400 Invalid status value', async({request}) => {
  const intake = await createIntake(request);
  const appointment = await createAppointment(request, { patientId: intake.patientId, scheduledAt: '2031-01-10T12:20', reason: 'Checkup'})
  const res = await request.patch(`/api/appointments/${appointment.id}/status`, {
    data: { status: 'bogus'},
    headers: { Authorization: `Bearer ${doctorToken}`}
  });
  expect(res.status()).toBe(400);
  expect(await res.json()).toEqual({ error: 'Validation failed', fields: { status: 'Invalid status value'}});
})

test('PATCH /appointments/99999999999999999999/status - 404 Appointment not found', async({request}) => {
  const res = await request.patch(`/api/appointments/99999999999999999999/status`, {
    data: { status: 'no_show'},
    headers: { Authorization: `Bearer ${doctorToken}`}
  });
  expect(res.status()).toBe(404);
  expect(await res.json()).toEqual({ error: 'Appointment not found'});
})

/**
 * No auth token - 401
 * 'doctor' role - 200/201
 * 'front_desk' - 200/201
 * Note: no 403, all roles are allowed
 */
test.describe('role checks', () => {

  test(`get appointments 401 - no auth header`, async ({ request }) => {
    const res = await request.get<{ appointments: Visit[] }>('/api/appointments');
    expect(res.status()).toBe(401);
    const json = await res.json();
    expect(json).toEqual({ error: 'Unauthorized' });
  });

  test(`get appointments 200 - with "doctor" role`, async ({ request }) => {
    const res = await request.get<{ appointments: Visit[] }>('/api/appointments', { headers: { Authorization: `Bearer ${doctorToken}` } });
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.appointments.length).toBeGreaterThanOrEqual(27)
  });

  test(`get appointments 200 - with "front_desk" role`, async ({ request }) => {
    const res = await request.get<{ appointments: Visit[] }>('/api/appointments', { headers: { Authorization: `Bearer ${deskToken}` } });
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.appointments.length).toBeGreaterThanOrEqual(27)
  });

  test(`post appointment 401 - no auth header`, async ({ request }) => {
    const patient = await createIntake(request);
    const res = await request.post<Visit>('/api/appointments',
      {
        data: { patientId: patient.patientId, scheduledAt: '2031-01-15T10:00', reason: 'Checkup' }
      },
    );
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthorized' });
  });

  test(`post appointment 201 - with "doctor" role`, async ({ request }) => {
    const patient = await createIntake(request);
    const res = await request.post<Visit>('/api/appointments',
      {
        headers: { Authorization: `Bearer ${doctorToken}` },
        data: { patientId: patient.patientId, scheduledAt: '2031-01-15T10:00', reason: 'Checkup' }
      },
    );
    expect(res.status()).toBe(201);
  });

  test(`post appointment 201 - with "front_desk" role`, async ({ request }) => {
    const patient = await createIntake(request);
    const res = await request.post<Visit>('/api/appointments',
      {
        headers: { Authorization: `Bearer ${deskToken}` },
        data: { patientId: patient.patientId, scheduledAt: '2031-01-15T10:00', reason: 'Checkup' }
      },
    );
    expect(res.status()).toBe(201);
  });

  test(`patch appointment 401  - no auth header`, async ({ request }) => {
    const intake = await createIntake(request);
    const appointment = await createAppointment(request, { patientId: intake.patientId, scheduledAt: '2031-01-10T12:20', reason: 'Checkup' });
    expect(appointment.status).toBe('scheduled');
    const res = await request.patch<Visit>(`/api/appointments/${appointment.id}/status`,
      {
        data: { status: 'cancelled' }
      },
    );
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthorized' });
  });

  test(`patch appointment 200 - with "doctor" role`, async ({ request }) => {
    const intake = await createIntake(request);
    const appointment = await createAppointment(request, { patientId: intake.patientId, scheduledAt: '2031-01-10T12:20', reason: 'Checkup' });
    expect(appointment.status).toBe('scheduled');
    const res = await request.patch<Visit>(`/api/appointments/${appointment.id}/status`,
      {
        headers: { Authorization: `Bearer ${doctorToken}` },
        data: { status: 'cancelled' }
      },
    );
    expect(res.status()).toBe(200);
  });

  test(`patch appointment 200 - with "front_desk" role`, async ({ request }) => {
    const intake = await createIntake(request);
    const appointment = await createAppointment(request, { patientId: intake.patientId, scheduledAt: '2031-01-10T12:20', reason: 'Checkup' });
    expect(appointment.status).toBe('scheduled');
    const res = await request.patch<Visit>(`/api/appointments/${appointment.id}/status`,
      {
        headers: { Authorization: `Bearer ${deskToken}` },
        data: { status: 'cancelled' }
      },
    );
    expect(res.status()).toBe(200);
  });
});