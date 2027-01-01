import { expect, test } from '../fixtures';
import { STAFF } from '../helpers/auth';

test.beforeEach(async ({ loginPage }) => {
  await loginPage.goto();
  await loginPage.login(STAFF.doctor.email, STAFF.doctor.password);
})

test.describe('booking specs', () => {

  test.beforeEach(async ({ bookingPage }) => {
    await bookingPage.goto();
  });

  // Only the first test uses patient 8 (Olga, who starts with 0 appointments); the others use patient 5,
  // so the tests do not depend on their order.
  test('booking an appointment for Olga shows a confirmation and raises her count to 1', async ({ bookingPage, patientsPage }) => {
    await bookingPage.book({ patientId: 8, scheduledAt: '2031-05-04T09:30', reason: 'E2E check' });
    await expect(bookingPage.success).toContainText('2031-05-04 09:30:00');

    await patientsPage.goto();
    await expect(patientsPage.row(8)).toContainText('Olga Petrova');
    await expect(patientsPage.appointmentCount(8)).toHaveText('1');
  });

  test('booking the same patient at the same time twice shows the conflict message', async ({ bookingPage }) => {
    const input = { patientId: 5, scheduledAt: '2031-06-01T10:00' };
    await bookingPage.book(input);
    await expect(bookingPage.success).toBeVisible();
    await bookingPage.book(input);
    await expect(bookingPage.error).toContainText('already has an appointment at that time');
  });

  test('a time in the past is rejected', async ({ bookingPage }) => {
    await bookingPage.book({ patientId: 5, scheduledAt: '2020-01-01T09:00' });
    await expect(bookingPage.errorScheduledAt).toContainText('Must be in the future');
    await expect(bookingPage.error).toContainText('Validation failed');
  });

  test('dismiss booked appointment', async ({ bookingPage }) => {
    await bookingPage.book({ patientId: 1, scheduledAt: '2039-02-06T05:00' });
    await expect(bookingPage.bookedRows).toHaveCount(1);
    await bookingPage.book({ patientId: 1, scheduledAt: '2039-03-06T05:00' });
    await expect(bookingPage.bookedRows).toHaveCount(2);

    // dismiss
    await bookingPage.dismissBooked(0);
    await expect(bookingPage.bookedRows).toHaveCount(1);
    await expect(bookingPage.bookedRows).toContainText(/2039-03-06 05:00:00/);

    // dismiss
    await bookingPage.dismissBooked(0);
    await expect(bookingPage.bookedRows).toHaveCount(0);
  });

  test('a server error on booking shows the message', async ({ page, bookingPage }) => {
    await page.route('**/api/appointments', async (route) => {
      await route.fulfill({ status: 500, json: { error: 'Internal error' } });
    });
    await bookingPage.goto();
    await bookingPage.book({ patientId: 5, scheduledAt: '2035-01-01T09:00', reason: 'Retry' });

    // assert 1: the error box shows the server's message
    await expect(bookingPage.error).toHaveText('Internal error');
    // assert 2: there is no success message
    await expect(bookingPage.success).toBeHidden();
    // assert 3: there is no error under the date and time field
    await expect(bookingPage.errorScheduledAt).toBeHidden();

    // assert 4: the patient is still selected
    await expect(bookingPage.patientSelect).toHaveValue('5');
    // assert 5: the date and time is still filled
    await expect(bookingPage.datetimeInput).toHaveValue('2035-01-01T09:00');
    // assert 6: the reason is still filled
    await expect(bookingPage.reasonInput).toHaveValue('Retry');
    // assert 7: the Book button can be clicked
    await expect(bookingPage.submitButton).toBeEnabled()
  });

  test('a 500 with a non-JSON body shows a fallback message', async ({ page, bookingPage }) => {
    await page.route('**/api/appointments', async (route) => {
      await route.fulfill({ status: 500, contentType: 'text/plain', body: 'Oops' });
    });
    await bookingPage.book({ patientId: 5, scheduledAt: '2035-01-02T09:00' });
    await expect(bookingPage.error).toHaveText('Request failed (500)');
  });

  test('verify submit button disabled while api state "submitting"', async ({ page, bookingPage }) => {
    let resolveRequest: () => void;
    // set a promise to resolve
    const requestGate = new Promise<void>((resolve) => {
      // save a reference of the resolve() into outside variable that can trigger promise to resolve
      resolveRequest = resolve;
    });

    await page.route('**/api/appointments*', async (route) => {
      await requestGate; // wait untill resolveRequest is called
      await route.continue();
    })

    await bookingPage.book({ patientId: 5, scheduledAt: '2034-01-01T09:00' });
    await expect(bookingPage.submitButton).toBeDisabled();

    resolveRequest!(); // route.continue() resume

    await expect(bookingPage.success).toHaveText('Booked for 2034-01-01 09:00:00');
    await expect(bookingPage.submitButton).toBeEnabled();
  });

  const data = [
    {
      name: 'patientId error',
      input: {
        status: 400,
        json: { error: 'Validation failed', fields: { patientId: 'Patient is required' } },
      },
      expected: { patientId: ['Patient is required'], reason: [], scheduledAt: [] },
    },
    {
      name: 'scheduledAt error',
      input: {
        status: 400,
        json: { error: 'Validation failed', fields: { scheduledAt: 'Date is required' } },
      },
      expected: { scheduledAt: ['Date is required'], reason: [], patientId: [] },
    },
    {
      name: 'reason error',
      input: {
        status: 400,
        json: { error: 'Validation failed', fields: { reason: 'At most 255 characters' } },
      },
      expected: { reason: ['At most 255 characters'], scheduledAt: [], patientId: [] },
    },
    {
      name: 'All errors',
      input: {
        status: 400,
        json: { error: 'Validation failed', fields: { patientId: 'Patient is required', scheduledAt: 'Date is required', reason: 'At most 255 characters' } },
      },
      expected: { reason: ['At most 255 characters'], scheduledAt: ['Date is required'], patientId: ['Patient is required'] }
    }
  ]

  for (const d of data) {
    test(d.name, async ({ page, bookingPage }) => {
      await page.route('**/api/appointments', async (route) => {
        await route.fulfill(d.input);
      })
      // route intercepted and mocked above
      await bookingPage.goto();
      await bookingPage.submitButton.click();

      await expect(bookingPage.errorPatientId).toHaveText(d.expected.patientId);
      await expect(bookingPage.errorScheduledAt).toHaveText(d.expected.scheduledAt);
      await expect(bookingPage.errorReason).toHaveText(d.expected.reason);
    })
  };

  test('a 409 conflict is shown and the form can be retried', async ({ page, bookingPage }) => {
    await page.route('**/api/appointments', async (route) => {
      await route.fulfill({ status: 409, json: { error: 'Patient already has an appointment at that time' } });
    });
    await bookingPage.book({ patientId: 5, scheduledAt: '2035-01-02T09:00' });
    await expect(bookingPage.error).toHaveText('Patient already has an appointment at that time');
    await expect(bookingPage.success).toBeHidden();
    await expect(bookingPage.submitButton).toBeEnabled();
  });
});

test('shows an error when the patient list fails to load', async ({ page, bookingPage }) => {
  // make the patients request fail with a 500 and { error: 'Internal error' }
  await page.route('**/api/patients?q=*', async (route) => {
    await route.fulfill({ status: 500, json: { error: 'Internal error' } });
  });

  await bookingPage.goto();
  // check: the error text, no success message, no patient selected
  await expect(bookingPage.error).toHaveText('Internal error');
  await expect(bookingPage.success).toBeHidden();
  await expect(bookingPage.patientSelect).toHaveValue('');
});
