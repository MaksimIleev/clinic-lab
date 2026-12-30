import { expect, test } from '../fixtures';

const labResult = { "id": 1, "visitId": 1, "testName": "Hemoglobin A1c", "value": null, "unit": "%", "status": "pending" };

test('nothing chosen: no table, no error', async({ labResultsPage }) => {
    await labResultsPage.goto();
    // nothig selected
    await expect(labResultsPage.select).toBeVisible();
    await expect(labResultsPage.labResultsError).toBeHidden();
    await expect(labResultsPage.labResultsTable).toBeHidden();
})

// Known problem: the client has no login and sends no token, so the API answers 401.
// When the login screen exists, change test.fail back to test.
test.fail('Ann (1): her two rows with their real values', async({ labResultsPage }) => {
    await labResultsPage.goto();
    await labResultsPage.selectPatientId(1); // Ann Backer
    await expect(labResultsPage.labResultsTable).toBeVisible();
    await expect(labResultsPage.labResultsError).toBeHidden();
    const rows = labResultsPage.getLabRows();
    await expect(rows).toHaveCount(2)
    // row 1
    await expect(rows.nth(0)).toContainText('Hemoglobin A1c');
    await expect(labResultsPage.getLabValue(1)).toHaveText('5.4');
    // row 2
    await expect(rows.nth(1)).toContainText('LDL cholesterol');
    await expect(labResultsPage.getLabValue(2)).toHaveText('128');
})

test('a pending result shows — and "1 pending"', async({ page, labResultsPage }) => {
    await labResultsPage.goto();
    // mock pending result
    await page.route("**/lab-results", async(route) => {
        await route.fulfill({ status: 200, json: {
            "labResults": [ labResult ]
        }});
    });
    await labResultsPage.selectPatientId(1);
    await expect(labResultsPage.labResultsTable).toBeVisible();
    await expect(labResultsPage.labResultsError).toBeHidden();
    const rows = labResultsPage.getLabRows();
    await expect(rows).toHaveCount(1);
    await expect(labResultsPage.labPendingCount).toHaveText('1 pending');
    await expect(labResultsPage.getLabValue(1)).toHaveText('—');
});

test('no lab results', async({ page, labResultsPage }) => {
    await labResultsPage.goto();
    // mock empty result
    await page.route("**/lab-results", async(route) => {
        await route.fulfill({ status: 200, json: {"labResults": [] }});
    });
    await labResultsPage.selectPatientId(1);
    await expect(labResultsPage.labResultsEmpty).toHaveText('No lab results.');
    await expect(labResultsPage.labResultsTable).toBeHidden();
    await expect(labResultsPage.labResultsError).toBeHidden();
});

test('internal error', async({ page, labResultsPage }) => {
    await labResultsPage.goto();
    // mock empty result
    await page.route("**/lab-results", async(route) => {
        await route.fulfill({ status: 500, json: { error: 'Internal error' }});
    });
    await labResultsPage.selectPatientId(1);
    await expect(labResultsPage.labResultsError).toHaveText('Internal error')
    await expect(labResultsPage.labResultsTable).toBeHidden();
    await expect(labResultsPage.labResultsEmpty).toBeHidden();
});

test('loading', async({ page, labResultsPage }) => {
    await labResultsPage.goto();

    let resolveRequest!: () => void;
    const gate = new Promise<void>((resolve) => { resolveRequest = resolve; });
    await page.route("**/lab-results", async(route) => {
        await gate;
        await route.fulfill({ status: 200, json: { labResults: [ labResult ] }});
    });
    await labResultsPage.selectPatientId(1);
    await expect(labResultsPage.labResultsLoading).toBeVisible();
    await expect(labResultsPage.labResultsLoading).toHaveText('Loading…');
    await expect(labResultsPage.labResultsTable).toBeHidden();
    await expect(labResultsPage.labResultsEmpty).toBeHidden();
    await expect(labResultsPage.labResultsError).toBeHidden();
    // release loading
    resolveRequest();
    await expect(labResultsPage.labResultsTable).toBeVisible();
    await expect(labResultsPage.labResultsLoading).toBeHidden();
    await expect(labResultsPage.labResultsEmpty).toBeHidden();
    await expect(labResultsPage.labResultsError).toBeHidden();
});