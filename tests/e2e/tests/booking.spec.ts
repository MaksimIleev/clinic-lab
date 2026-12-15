import { expect, test } from '@playwright/test';
import { BookingPage } from '../pages/BookingPage';
import { PatientsPage } from '../pages/PatientsPage';

// Only the first test uses patient 8 (Olga, who starts with 0 appointments); the others use patient 5,
// so the tests do not depend on their order.
test('booking an appointment for Olga shows a confirmation and raises her count to 1', async ({ page }) => {
  const booking = new BookingPage(page);
  await booking.goto();
  await booking.book({ patientId: 8, scheduledAt: '2031-05-04T09:30', reason: 'E2E check' });
  await expect(booking.success).toContainText('2031-05-04 09:30:00');

  const patients = new PatientsPage(page);
  await patients.goto();
  await expect(patients.row(8)).toContainText('Olga Petrova');
  await expect(patients.appointmentCount(8)).toHaveText('1');
});

test('booking the same patient at the same time twice shows the conflict message', async ({ page }) => {
  const booking = new BookingPage(page);
  await booking.goto();
  const input = { patientId: 5, scheduledAt: '2031-06-01T10:00' };
  await booking.book(input);
  await expect(booking.success).toBeVisible();
  await booking.book(input);
  await expect(booking.error).toContainText('already has an appointment at that time');
});

test('a time in the past is rejected', async ({ page }) => {
  const booking = new BookingPage(page);
  await booking.goto();
  await booking.book({ patientId: 5, scheduledAt: '2020-01-01T09:00' });
  await expect(booking.errorScheduledAt).toContainText('Must be in the future');
  await expect(booking.error).toContainText('Validation failed');
});

test('verify submit button disabled while api state "submitting"', async({ page}) => {
  let resolveRequest: () => void;
  // set a promise to resolve
  const requestGate = new Promise<void>((resolve) => {
    // save a reference of the resolve() into outside variable that can trigger promise to resolve
    resolveRequest = resolve;
  });

  await page.route('**/api/appointments*', async(route) => {
    await requestGate; // wait untill resolveRequest is called
    await route.continue();
  })

  const booking = new BookingPage(page);
  await booking.goto();
  await booking.book({ patientId: 5, scheduledAt: '2034-01-01T09:00' });
  await expect(booking.submitButton).toBeDisabled();

  resolveRequest!(); // route.continue() resume

  await expect(booking.success).toHaveText('Booked for 2034-01-01 09:00:00');
  await expect(booking.submitButton).toBeEnabled();
})

test('dismiss booked appointment', async({ page }) => {
  const booking = new BookingPage(page);
  await booking.goto();
  await booking.book({ patientId: 1, scheduledAt: '2039-02-06T05:00' });
  await expect(booking.bookedRows).toHaveCount(1);
  await booking.book({ patientId: 1, scheduledAt: '2039-03-06T05:00' });
  await expect(booking.bookedRows).toHaveCount(2);


  // dismiss
  await booking.dismissBooked(0);
  await expect(booking.bookedRows).toHaveCount(1);
  await expect(booking.bookedRows).toContainText(/2039-03-06 05:00:00/);

  // dismiss
  await booking.dismissBooked(0);
  await expect(booking.bookedRows).toHaveCount(0);
})

const data = [
  {
    name: 'patientId error',
    input: {
      status: 400,
      json: { error: 'Validation failed', fields: { patientId: 'Patient is required' }},
    },
     expected: { patientId: ['Patient is required'], reason: [], scheduledAt: [] },
  },
  {
    name: 'scheduledAt error',
    input: {
      status: 400,
      json: { error: 'Validation failed', fields: { scheduledAt: 'Date is required' }},
    },
    expected: { scheduledAt: ['Date is required'], reason: [], patientId: [] },
  },
  {
    name: 'reason error',
    input: {
      status: 400,
      json: { error: 'Validation failed', fields: { reason: 'At most 255 characters' }},
    },
    expected: { reason: ['At most 255 characters'], scheduledAt: [], patientId: [] },
  },
  {
    name: 'All errors',
    input: {
      status: 400,
      json: { error: 'Validation failed', fields: { patientId: 'Patient is required', scheduledAt: 'Date is required',  reason: 'At most 255 characters' }},
    },
    expected: { reason: ['At most 255 characters'], scheduledAt: ['Date is required'], patientId: ['Patient is required'] }
  }
]

for (const d of data) {
  test(d.name, async({ page })=> {
    const booking = new BookingPage(page);
    await booking.goto();

    await page.route('**/api/appointments', async(route) => {
      await route.fulfill(d.input);
    })

    // route intercepted and mocked above
    await booking.submitButton.click();

    await expect(booking.errorPatientId).toHaveText(d.expected.patientId);
    await expect(booking.errorScheduledAt).toHaveText(d.expected.scheduledAt);
    await expect(booking.errorReason).toHaveText(d.expected.reason);
  })
}
