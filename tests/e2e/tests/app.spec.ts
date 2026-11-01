import { expect, test } from '@playwright/test';
import { HomePage } from '../pages/HomePage';

test('home page shows the title and a healthy API and DB', async ({ page }) => {
  const home = new HomePage(page);
  await home.goto();
  await expect(home.title).toHaveText('clinic-lab');
  await expect(home.health).toHaveText('API: ok · DB: up');
});
