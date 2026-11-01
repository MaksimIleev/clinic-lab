import { expect, test } from '@playwright/test';
import { TID } from '../../../client/src/testids';

test('home page shows the title and a healthy API and DB', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId(TID.app.title)).toHaveText('clinic-lab');
  await expect(page.getByTestId(TID.app.health)).toHaveText('API: ok · DB: up');
});
