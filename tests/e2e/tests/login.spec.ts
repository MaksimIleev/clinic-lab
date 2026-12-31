import { expect, test } from '../fixtures';


test.beforeEach( async({ loginPage }) => {
  await loginPage.goto();
});

test('login success', async({ loginPage, labResultsPage }) => {
    await expect(loginPage.email).toBeVisible();
    await expect(loginPage.password).toBeVisible();
    await expect(loginPage.submit).toBeVisible();
    // no lab results yet
    await expect(labResultsPage.select).toBeHidden();
    await loginPage.login('doctor1@example.com', 'test-password1');
    await expect(labResultsPage.select).toBeVisible();
    // no login
    await expect(loginPage.email).toBeHidden();
    await expect(loginPage.password).toBeHidden();
    await expect(loginPage.submit).toBeHidden();
});

test('login error - Unauthorized', async({ loginPage, labResultsPage }) => {
    await loginPage.login('doctor1@example.com', 'wrong-password');
    await expect(loginPage.error).toHaveText('Unauthorized');
    await expect(loginPage.email).toHaveValue('doctor1@example.com');
    await expect(loginPage.password).toHaveValue('wrong-password');
    // no lab results page
    await expect(labResultsPage.select).toBeHidden();
});

test('login error - Internal error', async({ page, loginPage, labResultsPage }) => {
    await page.route('**/login', async(route) => {
        await route.fulfill({ status: 500, json: { error: 'Internal error' }});
    });
    await loginPage.login('doctor1@example.com', 'test-password1');
    await expect(loginPage.error).toHaveText('Internal error');
    // no lab results page
    await expect(labResultsPage.select).toBeHidden();
});