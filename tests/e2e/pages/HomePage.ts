import type { Locator, Page } from '@playwright/test';

export class HomePage {
  readonly title: Locator;
  readonly health: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('app-title');
    this.health = page.getByTestId('api-health');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }
}
