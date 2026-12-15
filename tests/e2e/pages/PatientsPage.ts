import type { Locator, Page } from '@playwright/test';

export class PatientsPage {
  readonly searchInput: Locator;
  readonly rows: Locator;
  readonly emptyState: Locator;
  readonly patientsLoading: Locator;
  readonly patientsError: Locator;

  constructor(private readonly page: Page) {
    this.searchInput = page.getByTestId('patient-search');
    this.rows = page.getByTestId(/^patient-row-/);
    this.emptyState = page.getByTestId('patients-empty');
    this.patientsLoading = page.getByTestId('patients-loading');
    this.patientsError = page.getByTestId('patients-error');
  }

  async goto(): Promise<void> {
    await this.page.goto('/#/patients');
  }

  async search(text: string): Promise<void> {
    await this.searchInput.fill(text);
  }

  row(id: number): Locator {
    return this.page.getByTestId(`patient-row-${id}`);
  }

  appointmentCount(id: number): Locator {
    return this.page.getByTestId(`patient-appointments-${id}`);
  }
}
