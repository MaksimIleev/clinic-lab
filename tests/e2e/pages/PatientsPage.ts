import type { Locator, Page } from '@playwright/test';
import { patientAppointmentsId, patientRowId, TID } from '../../../client/src/testids';

export class PatientsPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/#/patients');
  }

  async search(text: string): Promise<void> {
    await this.page.getByTestId(TID.patients.search).fill(text);
  }

  row(id: number): Locator {
    return this.page.getByTestId(patientRowId(id));
  }

  appointmentCount(id: number): Locator {
    return this.page.getByTestId(patientAppointmentsId(id));
  }

  rows(): Locator {
    return this.page.getByTestId(/^patient-row-/);
  }

  emptyState(): Locator {
    return this.page.getByTestId(TID.patients.empty);
  }
}
