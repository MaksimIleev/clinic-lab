import type { Locator, Page } from '@playwright/test';

export class BookingPage {
  readonly patientSelect: Locator;
  readonly datetimeInput: Locator;
  readonly reasonInput: Locator;
  readonly submitButton: Locator;
  readonly success: Locator;
  readonly error: Locator;
  readonly errorPatientId: Locator;
  readonly errorScheduledAt: Locator;
  readonly errorReason: Locator;
  readonly bookedRows: Locator;

  constructor(private readonly page: Page) {
    this.patientSelect = page.getByTestId('booking-patient');
    this.datetimeInput = page.getByTestId('booking-datetime');
    this.reasonInput = page.getByTestId('booking-reason');
    this.submitButton = page.getByTestId('booking-submit');
    this.success = page.getByTestId('booking-success');
    this.error = page.getByTestId('booking-error');
    this.errorPatientId = page.getByTestId('booking-error-patient-id');
    this.errorScheduledAt = page.getByTestId('booking-error-scheduled-at');
    this.errorReason = page.getByTestId('booking-error-reason');
    this.bookedRows = page.getByTestId(/^booked-row-/);
  }

  async goto(): Promise<void> {
    await this.page.goto('/#/book');
  }

  // scheduledAt is 'YYYY-MM-DDTHH:mm', the value format of a datetime-local input.
  async book(input: { patientId: number; scheduledAt: string; reason?: string }): Promise<void> {
    await this.patientSelect.selectOption(String(input.patientId));
    await this.datetimeInput.fill(input.scheduledAt);
    if (input.reason) await this.reasonInput.fill(input.reason);
    await this.submitButton.click();
  }

  async dismissBooked(index: number): Promise<void> {
    await this.bookedRows.nth(index)
      .getByTestId(/^booked-dismiss-/)
      .click();
  }
}
