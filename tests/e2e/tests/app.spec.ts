import { expect, test } from '../fixtures';

test('home page shows the title and a healthy API and DB', async ({ homePage: home }) => {
  await home.goto();
  await expect(home.title).toHaveText('clinic-lab');
  await expect(home.health).toHaveText('API: ok · DB: up');
});
