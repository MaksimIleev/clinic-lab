import { Locator, Page } from "@playwright/test";


export class LabResultsPage {

    readonly select: Locator;
    readonly labResultsEmpty: Locator;
    readonly labResultsLoading: Locator;
    readonly labResultsError: Locator;
    readonly labResultsTable: Locator;
    readonly labPendingCount: Locator;

    constructor(private readonly page: Page) {
        this.select = page.getByTestId('lab-patient');
        this.labResultsEmpty = page.getByTestId('lab-results-empty');
        this.labResultsLoading = page.getByTestId('lab-results-loading');
        this.labResultsError = page.getByTestId('lab-results-error');
        this.labResultsTable = page.getByTestId('lab-results-table');
        this.labPendingCount = page.getByTestId('lab-pending-count');
    }

    async goto(): Promise<void> {
        await this.page.goto('/#/results');
    }

    async selectPatientId(id: number) {
        await this.select.selectOption(String(id));
    }

    getLabRow(id: number): Locator {
        return this.page.getByTestId(`lab-row-${id}`);
    }

    getLabRows(): Locator {
        return this.page.getByTestId(/^lab-row-/);
    }

    getLabValue(id: number): Locator {
        return this.page.getByTestId(`lab-value-${id}`);
    }

    getLabValues(): Locator {
        return this.page.getByTestId(/^lab-value-/);
    }
}