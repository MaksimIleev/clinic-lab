// Playwright fixtures for ClinicLab: each spec asks for the page objects it needs by name,
// and Playwright builds a fresh one per test. Specs import `test` and `expect` from here.
// Docs: https://playwright.dev/docs/test-fixtures
import { test as base, expect } from '@playwright/test';
import { BookingPage } from './pages/BookingPage';
import { HomePage } from './pages/HomePage';
import { IntakePage } from './pages/IntakePage';
import { PatientsPage } from './pages/PatientsPage';
import { LabResultsPage } from './pages/LabResultsPage';
import { LoginPage } from './pages/LoginPage';

type PageObjects = {
  homePage: HomePage;
  patientsPage: PatientsPage;
  bookingPage: BookingPage;
  intakePage: IntakePage;
  labResultsPage: LabResultsPage;
  loginPage: LoginPage;
};

export const test = base.extend<PageObjects>({
  // Each fixture receives the built-in `page`, wraps it, and hands the object to the test with `use`.
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  patientsPage: async ({ page }, use) => {
    await use(new PatientsPage(page));
  },
  bookingPage: async ({ page }, use) => {
    await use(new BookingPage(page));
  },
  intakePage: async ({ page }, use) => {
    await use(new IntakePage(page));
  },
  labResultsPage: async ({ page }, use) => {
    await use(new LabResultsPage(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
});

export { expect };
