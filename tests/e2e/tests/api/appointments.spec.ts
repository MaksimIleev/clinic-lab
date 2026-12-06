import { expect, test } from '@playwright/test';
import { Visit, VisitStatus} from '../../../../server/src/domain/types'

async function getAppointmentsByStatus(status: VisitStatus, appointments: Visit[]): Promise<Visit[]> {
    return appointments.filter((a) => { return a.status === status });
}

test('status filter returns only that status', async ({ request }) => {
  const res = await request.get('/api/appointments?status=completed');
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
  const res = await request.get('/api/appointments');
  // status and how many
  expect(res.status()).toBe(200);
  const body = await res.json();
  const appointments = body.appointments;
  expect(appointments).toHaveLength(27);
  // 12 completed
  expect(await getAppointmentsByStatus('completed', appointments))
    .toHaveLength(12);
  // 6 scheduled
  expect(await getAppointmentsByStatus('scheduled', appointments))
    .toHaveLength(6);
  // 5 no_show
  expect(await getAppointmentsByStatus('no_show', appointments))
    .toHaveLength(5);
  // 4 cancelled
  expect(await getAppointmentsByStatus('cancelled', appointments))
    .toHaveLength(4);
});

test('unknown status is refused', async ({ request }) => {
  const res = await request.get('/api/appointments?status=bogus');
  // status and body
  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body).toEqual({
    error: `Invalid status: 'bogus'. Allowed statuses: scheduled, completed, cancelled, no_show`,
  });
});

test('booking creates an appointment, and the same slot is refused', async ({ request }) => {
  const data = { patientId: 8, scheduledAt: '2031-01-15T10:00', reason: 'Checkup' };

  const first = await request.post('/api/appointments', { data });
  expect(first.status()).toBe(201);

  const second = await request.post('/api/appointments', { data });
  expect(second.status()).toBe(409);
});