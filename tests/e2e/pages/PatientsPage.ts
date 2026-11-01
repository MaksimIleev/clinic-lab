import type { Locator, Page } from '@playwright/test';

export class PatientsPage {
  readonly searchInput: Locator;
  readonly rows: Locator;
  readonly emptyState: Locator;

  constructor(private readonly page: Page) {
    this.searchInput = page.getByTestId('patient-search');
    this.rows = page.getByTestId(/^patient-row-/);
    this.emptyState = page.getByTestId('patients-empty');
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
