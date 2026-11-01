import type { Locator, Page } from '@playwright/test';
import { TID } from '../../../client/src/testids';

export class BookingPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/#/book');
  }

  // scheduledAt is 'YYYY-MM-DDTHH:mm', the value format of a datetime-local input.
  async book(input: { patientId: number; scheduledAt: string; reason?: string }): Promise<void> {
    await this.page.getByTestId(TID.booking.patient).selectOption(String(input.patientId));
    await this.page.getByTestId(TID.booking.datetime).fill(input.scheduledAt);
    if (input.reason) await this.page.getByTestId(TID.booking.reason).fill(input.reason);
    await this.page.getByTestId(TID.booking.submit).click();
  }

  success(): Locator {
    return this.page.getByTestId(TID.booking.success);
  }

  error(): Locator {
    return this.page.getByTestId(TID.booking.error);
  }
}
